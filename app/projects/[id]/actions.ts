"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canAdministerTask, canCreateTaskForOwner } from "@/lib/access";
import { freshViewerAndUsers, requireLocalManagement } from "@/lib/airtable/authorization";
import { createRecords, deleteRecords, fieldIds, fieldString, getRecord, listAllRecords, updateRecord, updateRecords, type AirtableRecord } from "@/lib/airtable/client";
import { loadSites, resolveSite } from "@/lib/airtable/sites";
import { findExactSite, parseLocation } from "@/lib/site-location";
import { findSameProject } from "@/lib/task-generation";
import { parseFilterDate } from "@/lib/task-filters";
import { FIELDS, TABLES } from "@/lib/airtable/ids";
import { chooseDueDate, todayPacific } from "@/lib/dates";
import { plural } from "@/lib/plural";
import { planDayOneMove, type DayOneChange } from "@/lib/day-one";
import { dropExistingNames, validateExtraTask, validateExtraTasks } from "@/lib/project-tasks";
import { loadAppData, loadAppDataFresh } from "@/lib/airtable/load-app-data";
import { stageTemplateSteps, validateTemplate } from "@/lib/templates/rules";
import { tasksToTemplateSteps, templateRoleIds } from "@/lib/templates/from-project";
import { confirmationMatches, sharedTaskCount } from "@/lib/project-deletion";
import { scheduleCalendarSync } from "@/lib/google/sync-calendars";

export type AddTaskState = { error?: string };

type FreshContext = Awaited<ReturnType<typeof freshViewerAndUsers>>;

/**
 * Who an added task may be assigned to (Dec 1, Cecilia Ye). Admins: any active people and
 * any existing job titles. Staff: only themselves, in a project they already work on, and
 * no job titles (a job title would put the task on other people's lists). Leadership: none.
 */
async function checkNewAssignment({ viewer, users }: FreshContext, projectId: string, ownerIds: string[], roleIds: string[], roleExists: (id: string) => boolean) {
  for (const id of ownerIds) if (!users.some(u => u.id === id && u.active)) throw new Error("A selected person is no longer active. Reload before adding the task.");
  for (const id of roleIds) if (!roleExists(id)) throw new Error("A selected job title no longer exists. Reload before adding the task.");
  if (viewer.userType === "Admin") return;
  if (viewer.userType !== "Staff") throw new Error("Only Admins and Staff can add tasks. Leadership cannot add tasks.");
  const own = ownerIds.length === 1 && ownerIds[0] === viewer.id && roleIds.length === 0;
  const work = await listAllRecords(TABLES.work);
  const tasks = work.map(r => ({ projectId: fieldIds(r.fields, FIELDS.work.session)[0] || "", ownerIds: fieldIds(r.fields, FIELDS.work.owner), assignedRoleIds: fieldIds(r.fields, FIELDS.work.assignedRoles), assignedUserTypes: fieldIds(r.fields, FIELDS.work.assignedUserType) }));
  if (!own || !canCreateTaskForOwner(viewer, viewer, projectId, tasks)) throw new Error("Staff can add tasks only for themselves, in a project they already work on.");
}

/** Work fields for who the task is assigned to. */
function assignmentFields(ownerIds: string[], roleIds: string[]) {
  return { [FIELDS.work.owner]: ownerIds, [FIELDS.work.assignedRoles]: roleIds };
}

export async function addProjectTask(_previous: AddTaskState, form: FormData): Promise<AddTaskState> {
  const projectId = String(form.get("projectId") || "");
  try {
    requireLocalManagement();
    if (!/^rec[A-Za-z0-9]{14}$/.test(projectId)) throw new Error("Choose a valid project first.");
    const context = await freshViewerAndUsers();
    const { viewer } = context;
    await getRecord(TABLES.session, projectId);
    const draft = validateExtraTask({
      name: String(form.get("name") || ""), dueDate: String(form.get("dueDate") || ""),
      category: String(form.get("category") || ""), note: String(form.get("note") || ""),
      ownerIds: form.getAll("ownerIds").map(String), roleIds: form.getAll("roleIds").map(String),
    });
    const roles = (await loadAppData()).roles;
    await checkNewAssignment(context, projectId, draft.ownerIds, draft.roleIds, id => roles.some(role => role.id === id));
    await createRecords(TABLES.work, [{
      [FIELDS.work.session]: [projectId], [FIELDS.work.taskName]: draft.name,
      ...assignmentFields(draft.ownerIds, draft.roleIds), [FIELDS.work.category]: draft.category,
      ...(draft.dueDate ? { [FIELDS.work.dueDateSaved]: draft.dueDate } : {}),
      [FIELDS.work.notes]: `${todayPacific()} · ${viewer.name}: Task created.${draft.note ? `\n${draft.note}` : ""}`,
    }]);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add this task." };
  }
  scheduleCalendarSync(); // Google Calendar follows the change
  revalidatePath("/", "layout");
  redirect(`/projects/${projectId}?saved=task-added`);
}

export type DeleteProjectState = { error?: string };

/** Admin only, local development only. Permanently deletes a project and all of its tasks. */
export async function deleteProject(_previous: DeleteProjectState, form: FormData): Promise<DeleteProjectState> {
  try {
    requireLocalManagement();
    const projectId = String(form.get("projectId") || "");
    if (!/^rec[A-Za-z0-9]{14}$/.test(projectId)) throw new Error("Choose a valid project first.");
    const { viewer } = await freshViewerAndUsers();
    if (viewer.userType !== "Admin") throw new Error("Only an Admin can delete a project.");
    await getRecord(TABLES.session, projectId); // the project must still exist
    if (!confirmationMatches(String(form.get("confirmation") || ""))) throw new Error("Type the word delete to confirm. Nothing was deleted.");
    const tasks = (await listAllRecords(TABLES.work)).filter(r => fieldIds(r.fields, FIELDS.work.session).includes(projectId));
    if (sharedTaskCount(projectId, tasks.map(r => fieldIds(r.fields, FIELDS.work.session))) > 0) throw new Error("Some tasks are linked to more than one project. An Admin needs to check Airtable first. Nothing was deleted.");
    // Tasks first, then the project, so an interrupted delete can simply be repeated.
    await deleteRecords(TABLES.work, tasks.map(r => r.id));
    await deleteRecords(TABLES.session, [projectId]);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not delete this project." };
  }
  scheduleCalendarSync(); // Google Calendar follows the change
  revalidatePath("/", "layout");
  redirect("/projects?deleted=1");
}

/**
 * Points the project at the Site typed in the form (existing or new). Returns
 * false, without writing, when the project already has that location.
 * Callers check permissions first (saveProjectDetails).
 */
async function applyLocation(projectId: string, form: FormData): Promise<boolean> {
  const loc = { city: String(form.get("city") || ""), state: String(form.get("state") || ""), venue: String(form.get("venue") || "") };
  const parsed = parseLocation(loc);
  if (!parsed.ok) throw new Error(parsed.error);

  const session = await getRecord(TABLES.session, projectId);
  const currentSiteIds = fieldIds(session.fields, FIELDS.session.site);
  // A project that matches an existing site could now duplicate another project. Check before creating anything.
  const existing = findExactSite(await loadSites(), parsed.value);
  if (existing) {
    if (currentSiteIds.length === 1 && currentSiteIds[0] === existing.id) return false;
    const sessions = (await listAllRecords(TABLES.session)).filter(r => r.id !== projectId).map(r => ({
      id: r.id, startDate: fieldString(r.fields, FIELDS.session.startDate),
      siteIds: fieldIds(r.fields, FIELDS.session.site), templateIds: fieldIds(r.fields, FIELDS.session.template),
    }));
    const clash = findSameProject(sessions, { siteId: existing.id, templateId: fieldIds(session.fields, FIELDS.session.template)[0] || "", startDate: fieldString(session.fields, FIELDS.session.startDate) });
    if (clash.length > 0) throw new Error("Another project already has that location, task template and Day 1. Nothing was changed.");
  }
  const { siteId } = await resolveSite(loc, form.get("confirmNew") === "on");
  await updateRecord(TABLES.session, projectId, { [FIELDS.session.site]: [siteId] });
  return true;
}

export type SaveTemplateState = { error?: string };

/**
 * Admin only, local development only. Saves a project's current tasks as a new
 * Active template. The project itself is not changed. Tasks with no due date
 * are left out. Dependencies are not copied.
 */
export async function saveProjectAsTemplate(_previous: SaveTemplateState, form: FormData): Promise<SaveTemplateState> {
  const projectId = String(form.get("projectId") || "");
  let templateId = "";
  let skipped = 0;
  try {
    requireLocalManagement();
    if (!/^rec[A-Za-z0-9]{14}$/.test(projectId)) throw new Error("Choose a valid project first.");
    const { viewer } = await freshViewerAndUsers();
    if (viewer.userType !== "Admin") throw new Error("Only an Admin can save a template.");
    const name = String(form.get("name") || "").trim();
    if (!name) throw new Error("Give the template a name.");
    const data = await loadAppDataFresh(); // a save reads Airtable directly, never the kept copy pages use
    const project = data.projects.find(p => p.id === projectId);
    if (!project) throw new Error("This project was not found.");
    const templates = await listAllRecords(TABLES.templates);
    if (templates.some(t => fieldString(t.fields, FIELDS.templates.name).trim().toLowerCase() === name.toLowerCase())) throw new Error("That template name is already in use. Choose another name.");
    const { steps, skipped: left } = tasksToTemplateSteps(data.tasks.filter(t => t.projectId === projectId).map(t => ({
      name: t.name, description: t.longDescription, dueDate: t.dueDate, roleIds: templateRoleIds(t, data.users), category: t.category,
    })), project.startDate);
    if (steps.length === 0) throw new Error("This project has no tasks with a due date to save.");
    skipped = left.length;
    const roles = await listAllRecords(TABLES.roles);
    const draft = validateTemplate({ name, status: "Active", steps }, new Set(roles.map(r => r.id)), new Set());
    const stepIds = await stageTemplateSteps(draft, [], {
      name: FIELDS.steps.shortDescription, description: FIELDS.steps.longDescription,
      days: FIELDS.steps.days, roles: FIELDS.steps.roles, category: FIELDS.steps.category,
      dependencies: FIELDS.steps.dependancies,
    }, { create: values => createRecords(TABLES.steps, values), update: async () => {} });
    const [created] = await createRecords(TABLES.templates, [{
      [FIELDS.templates.name]: draft.name, [FIELDS.templates.status]: "Active", [FIELDS.templates.steps]: stepIds,
    }]);
    templateId = created.id;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save this template." };
  }
  revalidatePath("/", "layout");
  redirect(`/projects/${projectId}?saved=template&skipped=${skipped}&tpl=${templateId}`);
}

/** Adds several template steps to a project at once, all with one owner. Same permission checks as one task. */
export async function addProjectTasks(_previous: AddTaskState, form: FormData): Promise<AddTaskState> {
  const projectId = String(form.get("projectId") || "");
  let added = 0, skipped = 0;
  try {
    requireLocalManagement();
    if (!/^rec[A-Za-z0-9]{14}$/.test(projectId)) throw new Error("Choose a valid project first.");
    const context = await freshViewerAndUsers();
    const { viewer } = context;
    await getRecord(TABLES.session, projectId);
    let raw: unknown;
    try { raw = JSON.parse(String(form.get("tasks") || "[]")); } catch { throw new Error("Could not read the chosen steps. Reload and try again."); }
    // "step": each task keeps its step's job titles, as when a project is created; otherwise one assignment for all.
    const useStepRoles = form.get("assignMode") === "step" && viewer.userType === "Admin";
    const drafts = validateExtraTasks(raw as { name: string; dueDate: string; category: string; roleIds?: string[] }[],
      useStepRoles ? "step" : { ownerIds: form.getAll("ownerIds").map(String), roleIds: form.getAll("roleIds").map(String) });
    const data = await loadAppDataFresh(); // fresh, so a step added a moment ago is not added twice
    const roleExists = (id: string) => data.roles.some(role => role.id === id);
    for (const draft of useStepRoles ? drafts : drafts.slice(0, 1)) await checkNewAssignment(context, projectId, draft.ownerIds, draft.roleIds, roleExists);
    const existing = data.tasks.filter(t => t.projectId === projectId).map(t => t.name);
    const result = dropExistingNames(drafts, existing);
    skipped = result.skipped;
    if (result.toAdd.length === 0) throw new Error("Every chosen step is already a task in this project. Nothing was added.");
    const created = await createRecords(TABLES.work, result.toAdd.map(draft => ({
      [FIELDS.work.session]: [projectId], [FIELDS.work.taskName]: draft.name,
      ...assignmentFields(draft.ownerIds, draft.roleIds), [FIELDS.work.category]: draft.category,
      ...(draft.dueDate ? { [FIELDS.work.dueDateSaved]: draft.dueDate } : {}),
      [FIELDS.work.notes]: `${todayPacific()} · ${viewer.name}: Task created.`,
    })));
    added = created.length;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add these tasks." };
  }
  scheduleCalendarSync(); // Google Calendar follows the change
  revalidatePath("/", "layout");
  redirect(`/projects/${projectId}?saved=tasks-added&added=${added}&skipped=${skipped}`);
}


/** Writes Due Date (Saved) for each change, 10 per request. Returns how many were written before any error. */
async function writeDueDates(changes: DayOneChange[], pick: (c: DayOneChange) => string): Promise<{ written: number; error?: unknown }> {
  let written = 0;
  for (let start = 0; start < changes.length; start += 10) {
    const batch: AirtableRecord[] = changes.slice(start, start + 10).map(c => ({ id: c.id, fields: { [FIELDS.work.dueDateSaved]: pick(c) || null } }));
    try {
      if (start) await new Promise(resolve => setTimeout(resolve, 220)); // stay under 5 requests per second
      await updateRecords(TABLES.work, batch);
    } catch (error) {
      return { written, error };
    }
    written += batch.length;
  }
  return { written };
}

/**
 * Moves a project's Day 1: every open task's due date moves by the same number
 * of days; completed tasks keep their dates (CLAUDE.md > Timeline rules). Task
 * dates are written first and Day 1 last. If Airtable fails partway, the task
 * dates already written are put back, so the project is left as it was.
 * Callers check permissions first (saveProjectDetails).
 */
async function applyDayOne(projectId: string, form: FormData): Promise<{ moved: number; kept: number; shiftDays: number }> {
  const S = FIELDS.session;
  const W = FIELDS.work;
  const session = await getRecord(TABLES.session, projectId);
  const oldDayOne = fieldString(session.fields, S.startDate).slice(0, 10);
  // The date picker sends "YYYY-MM-DD"; MM/DD/YYYY is accepted too. "" if it is not a real date.
  const newDayOne = parseFilterDate(String(form.get("newDayOne") || ""));
  if (!newDayOne) throw new Error("Enter the new Day 1 as a date.");
  // The page showed this Day 1. If someone changed it since, start again from the current value.
  if (oldDayOne !== String(form.get("currentDayOne") || "")) throw new Error("Day 1 changed while you were editing. Reload the page and try again.");

  // Same Site + Template + Day 1 would duplicate another project (Duplicate projects rule).
  const sessions = (await listAllRecords(TABLES.session)).filter(r => r.id !== projectId).map(r => ({
    id: r.id, startDate: fieldString(r.fields, S.startDate),
    siteIds: fieldIds(r.fields, S.site), templateIds: fieldIds(r.fields, S.template),
  }));
  const siteId = fieldIds(session.fields, S.site)[0] || "";
  if (siteId && findSameProject(sessions, { siteId, templateId: fieldIds(session.fields, S.template)[0] || "", startDate: newDayOne }).length > 0) {
    throw new Error("Another project already has this location, task template and Day 1. Nothing was changed.");
  }

  const work = (await listAllRecords(TABLES.work)).filter(r => fieldIds(r.fields, W.session).includes(projectId));
  if (work.some(r => fieldIds(r.fields, W.session).length > 1)) throw new Error("Some tasks are linked to more than one project. An Admin needs to check Airtable first. Nothing was changed.");
  const plan = planDayOneMove(oldDayOne, newDayOne, work.map(r => {
    const days = r.fields[W.days];
    const savedDate = fieldString(r.fields, W.dueDateSaved);
    return {
      id: r.id,
      savedDate,
      completed: Boolean(fieldString(r.fields, W.completedDate)),
      dueDate: chooseDueDate({ saved: savedDate, startDate: oldDayOne, days: Array.isArray(days) ? days[0] : days, formula: fieldString(r.fields, W.dueDate) }),
    };
  }));

  const forward = await writeDueDates(plan.changes, c => c.to);
  if (forward.error) {
    const undo = await writeDueDates(plan.changes.slice(0, forward.written), c => c.from);
    throw new Error(undo.error
      ? `Airtable stopped partway and ${plural(forward.written - undo.written, "task date")} could not be put back. Day 1 was not changed. Ask the team to check this project before trying again.`
      : "Airtable stopped partway. Nothing was changed. Please try again.");
  }
  try {
    await updateRecord(TABLES.session, projectId, { [S.startDate]: newDayOne });
  } catch {
    const undo = await writeDueDates(plan.changes, c => c.from);
    throw new Error(undo.error
      ? "Day 1 could not be saved, and some task dates could not be put back. Ask the team to check this project before trying again."
      : "Day 1 could not be saved. Nothing was changed. Please try again.");
  }
  return { moved: plan.moved, kept: plan.kept, shiftDays: plan.shiftDays };
}

export type ProjectDetailsState = { error?: string };

/**
 * Admin only, local development only (or ALLOW_ADMIN_ON_LIVE). The "Project
 * details" form saves the location and Day 1 together (Nov 17, Cecilia Ye):
 * location first, then Day 1. Each part keeps its own checks; a part that did
 * not change is skipped.
 */
export async function saveProjectDetails(_previous: ProjectDetailsState, form: FormData): Promise<ProjectDetailsState> {
  const projectId = String(form.get("projectId") || "");
  let locationChanged = false;
  let day: { moved: number; kept: number; shiftDays: number } | null = null;
  try {
    requireLocalManagement();
    if (!/^rec[A-Za-z0-9]{14}$/.test(projectId)) throw new Error("Choose a valid project first.");
    const { viewer } = await freshViewerAndUsers();
    if (!canAdministerTask(viewer)) throw new Error("Only an Admin can change a project's details.");
    const dayOneChanged = parseFilterDate(String(form.get("newDayOne") || "")) !== String(form.get("currentDayOne") || "");

    locationChanged = await applyLocation(projectId, form);
    if (dayOneChanged) {
      try {
        day = await applyDayOne(projectId, form);
      } catch (error) {
        if (!locationChanged) throw error;
        scheduleCalendarSync();
        revalidatePath("/", "layout");
        return { error: `The location was saved, but Day 1 was not changed: ${error instanceof Error ? error.message : "unknown error."}` };
      }
    }
    if (!locationChanged && !day) throw new Error("Nothing changed. Edit the location or Day 1, then save.");
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save the project details." };
  }
  scheduleCalendarSync(); // Google Calendar follows the change
  revalidatePath("/", "layout");
  const dayPart = day ? `&moved=${day.moved}&kept=${day.kept}&shift=${day.shiftDays}` : "";
  redirect(`/projects/${projectId}?saved=details&loc=${locationChanged ? 1 : 0}${dayPart}`);
}
