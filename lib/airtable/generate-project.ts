import "server-only";

import {
  NEW_SESSION_DURATION_DAYS,
  NEW_SESSION_STATUS,
  findSameProject,
  isRealDate,
  pickSteps,
  planMissingTasks,
  stepsWithoutDays,
  type PlannedTask,
  type ProjectRequest,
  type SessionInfo,
  type StepInfo,
} from "@/lib/task-generation";
import { createRecords, fieldIds, fieldString, listAllRecords } from "./client";
import { FIELDS, TABLES } from "./ids";
import { managementOpen } from "@/lib/management";
import { plural } from "@/lib/plural";

// Stage 2: create a project (Session) and its tasks (Work) from a Template.
// The rules live in lib/task-generation.ts; this file reads and writes Airtable.
// Callers must check that the user is an Admin first.

/** Why project creation is not allowed in this environment, or "" if it is. */
export function creationBlockedReason(): string {
  // Until sign-in exists (build stage 4), anyone can pick any user in the
  // "Viewing as" menu, so creating projects only works in local development.
  if (!managementOpen()) {
    return "Creating projects is turned off here until sign-in is added.";
  }
  return "";
}

export type SiteOption = { id: string; label: string };
export type TemplateStepOption = { id: string; name: string; days: number | null; category: string };
export type TemplateOption = { id: string; name: string; stepCount: number; steps: TemplateStepOption[] };

/** Sites and active Templates (with at least one Step) for the project form. */
export async function loadProjectOptions(): Promise<{
  sites: SiteOption[];
  templates: TemplateOption[];
}> {
  const siteRecords = await listAllRecords(TABLES.site);
  const templateRecords = await listAllRecords(TABLES.templates);
  const stepRecords = await listAllRecords(TABLES.steps);
  const stepById = new Map(stepRecords.map((r) => [r.id, r]));

  const sites = siteRecords
    .map((r) => {
      const name = fieldString(r.fields, FIELDS.site.programName);
      const location = fieldString(r.fields, FIELDS.site.programLocation);
      return { id: r.id, label: location ? `${name} (${location})` : name };
    })
    .filter((s) => s.label)
    .sort((a, b) => a.label.localeCompare(b.label));

  const templates = templateRecords
    .map((r) => ({
      id: r.id,
      name: fieldString(r.fields, FIELDS.templates.name),
      status: fieldString(r.fields, FIELDS.templates.status),
      stepIds: fieldIds(r.fields, FIELDS.templates.steps),
      stepCount: fieldIds(r.fields, FIELDS.templates.steps).length,
    }))
    .filter((t) => t.status === "Active" && t.stepCount > 0)
    .map(({ id, name, stepCount, stepIds }) => ({
      id,
      name,
      stepCount,
      steps: stepIds.flatMap((stepId) => {
        const step = stepById.get(stepId);
        if (!step) return [];
        const days = step.fields[FIELDS.steps.days];
        return [{
          id: stepId,
          name: fieldString(step.fields, FIELDS.steps.shortDescription),
          days: typeof days === "number" ? days : null,
          category: fieldString(step.fields, FIELDS.steps.category),
        }];
      }),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return { sites, templates };
}

export type ProjectPlan = {
  existingSessionId: string | null; // set if the same project already exists
  totalSteps: number;
  alreadyPresent: number;
  toCreate: PlannedTask[];
};

/**
 * Reads Airtable and works out what creating this project would do.
 * Writes nothing. Throws a readable error if the request can't be done.
 */
export async function planProject(request: ProjectRequest): Promise<ProjectPlan> {
  if (!isRealDate(request.startDate)) {
    throw new Error("Day 1 must be a real date.");
  }

  // Sequential to stay under Airtable's ~5 requests/second limit.
  const siteRecords = await listAllRecords(TABLES.site);
  const templateRecords = await listAllRecords(TABLES.templates);
  const sessionRecords = await listAllRecords(TABLES.session);
  const workRecords = await listAllRecords(TABLES.work);

  if (!siteRecords.some((r) => r.id === request.siteId)) {
    throw new Error("That site was not found. Refresh the page and try again.");
  }
  const template = request.templateId ? templateRecords.find((r) => r.id === request.templateId) : null;
  if (request.templateId && (!template || fieldString(template.fields, FIELDS.templates.status) !== "Active")) {
    throw new Error("That task template was not found or is not active.");
  }

  const sessions: SessionInfo[] = sessionRecords.map((r) => ({
    id: r.id,
    startDate: fieldString(r.fields, FIELDS.session.startDate),
    siteIds: fieldIds(r.fields, FIELDS.session.site),
    templateIds: fieldIds(r.fields, FIELDS.session.template),
  }));
  const sameProject = findSameProject(sessions, request);
  if (sameProject.length > 1) {
    throw new Error("More than one project already has this site, task template and Day 1. An admin needs to check Airtable first. Nothing was created.");
  }
  if (sameProject.length === 1) {
    // Decided Nov 6 by Carmen: preserve all existing tasks, including when
    // the template has new steps. The UI offers project details or Skip.
    return {
      existingSessionId: sameProject[0].id,
      totalSteps: template ? fieldIds(template.fields, FIELDS.templates.steps).length : 0,
      alreadyPresent: workRecords.filter(r => fieldIds(r.fields, FIELDS.work.session).includes(sameProject[0].id)).length,
      toCreate: [],
    };
  }

  // No profile: an empty project. Tasks are added by hand afterwards.
  if (!template) {
    return { existingSessionId: null, totalSteps: 0, alreadyPresent: 0, toCreate: [] };
  }

  const stepRecords = await listAllRecords(TABLES.steps);
  const stepById = new Map(stepRecords.map((r) => [r.id, r]));
  let steps: StepInfo[] = [];
  for (const stepId of fieldIds(template.fields, FIELDS.templates.steps)) {
    const r = stepById.get(stepId);
    if (!r) throw new Error("The task template links to a Step that no longer exists. Nothing was created.");
    const days = r.fields[FIELDS.steps.days];
    steps.push({
      id: r.id,
      name: fieldString(r.fields, FIELDS.steps.shortDescription),
      days: typeof days === "number" ? days : null,
      roleIds: fieldIds(r.fields, FIELDS.steps.roles),
      category: fieldString(r.fields, FIELDS.steps.category),
    });
  }
  if (steps.length === 0) {
    throw new Error("That task template has no steps yet.");
  }
  if (request.stepIds) steps = pickSteps(steps, request.stepIds);
  const noDays = stepsWithoutDays(steps);
  if (noDays.length > 0) {
    throw new Error(
      `These steps have no Days value, so no due date can be set. Nothing was created: ${noDays.map((s) => s.name || s.id).join("; ")}`,
    );
  }

  const works = workRecords.map((r) => ({
    id: r.id,
    sessionIds: fieldIds(r.fields, FIELDS.work.session),
    stepIds: fieldIds(r.fields, FIELDS.work.steps),
  }));
  // A new Session has no tasks yet, so plan against a placeholder id.
  const plan = planMissingTasks("(new)", request.startDate, steps, works);
  if (plan.duplicateStepIds.length > 0) {
    throw new Error(
      `This project already has ${plural(plan.duplicateStepIds.length, "step")} with more than one task. An admin needs to fix that in Airtable first. Nothing was created.`,
    );
  }

  return {
    existingSessionId: null,
    totalSteps: steps.length,
    alreadyPresent: plan.alreadyPresent,
    toCreate: plan.toCreate,
  };
}

export type ProjectResult = {
  sessionId: string;
  sessionCreated: boolean;
  totalSteps: number;
  tasksCreated: number;
  alreadyPresent: number;
};

/**
 * Creates the project and its missing tasks.
 * Same Site + Template + Day 1 keeps the existing Session and its tasks intact.
 */
export async function generateProject(request: ProjectRequest): Promise<ProjectResult> {
  const plan = await planProject(request);

  if (plan.existingSessionId) return {
    sessionId: plan.existingSessionId, sessionCreated: false,
    totalSteps: plan.totalSteps, tasksCreated: 0, alreadyPresent: plan.alreadyPresent,
  };

  let sessionId = plan.existingSessionId;
  const sessionCreated = !sessionId;
  if (!sessionId) {
    const [session] = await createRecords(TABLES.session, [
      {
        [FIELDS.session.startDate]: request.startDate,
        [FIELDS.session.site]: [request.siteId],
        ...(request.templateId ? { [FIELDS.session.template]: [request.templateId] } : {}),
        [FIELDS.session.durationDays]: NEW_SESSION_DURATION_DAYS,
        [FIELDS.session.status]: NEW_SESSION_STATUS,
      },
    ]);
    sessionId = session.id;
  }

  const created = await createRecords(
    TABLES.work,
    plan.toCreate.map((task) => ({
      [FIELDS.work.steps]: [task.stepId],
      [FIELDS.work.session]: [sessionId],
      [FIELDS.work.assignedRoles]: task.roleIds,
      [FIELDS.work.dueDateSaved]: task.dueDate,
      [FIELDS.work.category]: task.category || "",
    })),
  );

  return {
    sessionId,
    sessionCreated,
    totalSteps: plan.totalSteps,
    tasksCreated: created.length,
    alreadyPresent: plan.alreadyPresent,
  };
}
