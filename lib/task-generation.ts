// Stage 2: the rules for turning a Template's Steps into a project's tasks.
// This file only calculates. It never talks to Airtable, so it can be tested
// on its own (see task-generation.test.ts). The rules are in docs/data-model.md
// > Rules > Generating tasks.

import { dueDateFrom } from "./dates.ts";

// Decided (Stage 2): every new Session gets these values.
export const NEW_SESSION_DURATION_DAYS = 5;
export const NEW_SESSION_STATUS = "Not started";

export type ProjectRequest = {
  siteId: string;
  templateId: string; // "" = an empty project with no profile
  startDate: string; // Day 1, "YYYY-MM-DD"
  // If set, only these steps of the profile become tasks (an empty list = no tasks).
  // If not set, every step of the profile becomes a task.
  stepIds?: string[];
};

export type StepInfo = {
  id: string;
  name: string;
  days: number | null; // null if the Step has no Days value
  roleIds: string[];
  category?: string;
};

export type SessionInfo = {
  id: string;
  startDate: string;
  siteIds: string[];
  templateIds: string[];
};

export type WorkInfo = {
  id: string;
  sessionIds: string[];
  stepIds: string[];
};

export type PlannedTask = {
  stepId: string;
  roleIds: string[]; // goes into Work > Assigned Roles
  dueDate: string; // goes into Work > Due Date (Saved)
  category?: string;
};

/** True only for a real calendar date written as "YYYY-MM-DD" (so not 2026-02-30). */
export function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/**
 * Sessions that count as the same project as the request:
 * same Site, same Template and same Day 1.
 */
export function findSameProject(sessions: SessionInfo[], request: ProjectRequest): SessionInfo[] {
  return sessions.filter(
    (s) =>
      s.startDate === request.startDate &&
      s.siteIds.includes(request.siteId) &&
      (request.templateId ? s.templateIds.includes(request.templateId) : s.templateIds.length === 0),
  );
}

/**
 * Keeps only the chosen steps, in the profile's own order.
 * Throws if a chosen step is not part of the profile.
 */
export function pickSteps(steps: StepInfo[], chosenIds: string[]): StepInfo[] {
  const known = new Set(steps.map((s) => s.id));
  if (chosenIds.some((id) => !known.has(id))) {
    throw new Error("A chosen step is not part of this task template. Reload the page and try again. Nothing was created.");
  }
  const chosen = new Set(chosenIds);
  return steps.filter((s) => chosen.has(s.id));
}

/** Steps whose Days value is missing, so no due date can be calculated. */
export function stepsWithoutDays(steps: StepInfo[]): StepInfo[] {
  return steps.filter((s) => typeof s.days !== "number" || !Number.isFinite(s.days));
}

export type TaskPlan = {
  toCreate: PlannedTask[];
  alreadyPresent: number;
  // Steps that already have more than one task in this Session. If this list
  // is not empty, nothing should be written; an admin needs to look first.
  duplicateStepIds: string[];
};

/**
 * Works out which tasks a Session is still missing.
 * One task per Step; a Step that already has a task in this Session is skipped,
 * so running this twice never creates duplicates. Tasks in other Sessions are
 * ignored, so other projects are never touched.
 */
export function planMissingTasks(
  sessionId: string,
  startDate: string,
  steps: StepInfo[],
  works: WorkInfo[],
): TaskPlan {
  const taskCountByStep = new Map<string, number>();
  for (const work of works) {
    if (!work.sessionIds.includes(sessionId)) continue;
    for (const stepId of work.stepIds) {
      taskCountByStep.set(stepId, (taskCountByStep.get(stepId) ?? 0) + 1);
    }
  }

  const duplicateStepIds = [...taskCountByStep]
    .filter(([, count]) => count > 1)
    .map(([stepId]) => stepId);

  const toCreate: PlannedTask[] = [];
  let alreadyPresent = 0;
  for (const step of steps) {
    if (taskCountByStep.has(step.id)) {
      alreadyPresent += 1;
      continue;
    }
    toCreate.push({
      stepId: step.id,
      roleIds: [...step.roleIds],
      dueDate: dueDateFrom(startDate, step.days as number),
      ...(step.category ? { category: step.category } : {}),
    });
  }

  return { toCreate, alreadyPresent, duplicateStepIds };
}
