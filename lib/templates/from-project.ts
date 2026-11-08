// Turns a finished or running project's tasks into the steps of a new template.
// Pure: no Airtable here. A task becomes a step whose Days is how many days
// before Day 1 it was due (positive = before, negative = after), so Day 1 + Days
// reproduces the same schedule for the next project.

import { daysBetween, isIsoDate } from "../dates.ts";
import type { TemplateStep } from "./rules.ts";

export type ProjectTaskInput = {
  name: string;
  description: string;
  dueDate: string; // "YYYY-MM-DD" or ""
  roleIds: string[];
  category: string;
};

export type FromProject = { steps: TemplateStep[]; skipped: string[] };

/**
 * The roles a task's template step should get. A template cannot name people,
 * so each Owner is replaced by the role(s) that person holds (Users → Roles),
 * and added to the task's own Assigned Roles. Decided Nov 6 (Carmen).
 * ASSUMPTION: an owner with several roles gives the step all of them; an owner
 * with no role adds nothing (see docs/open-questions.md).
 */
export function templateRoleIds(
  task: { assignedRoleIds: string[]; ownerIds: string[] },
  users: { id: string; roleIds: string[] }[],
): string[] {
  const rolesOf = new Map(users.map((u) => [u.id, u.roleIds]));
  return [...new Set([...task.assignedRoleIds, ...task.ownerIds.flatMap((id) => rolesOf.get(id) ?? [])])];
}

/**
 * Steps are ordered from the earliest due task to the latest.
 * Tasks with no name or no due date cannot be given a Days value and are
 * returned in `skipped` instead (by name) so the person can be told.
 */
export function tasksToTemplateSteps(tasks: ProjectTaskInput[], startDate: string): FromProject {
  if (!isIsoDate(startDate)) throw new Error("This project has no Day 1 date, so its tasks cannot be saved as a template.");
  const steps: TemplateStep[] = [];
  const skipped: string[] = [];
  tasks.forEach((task, index) => {
    const name = task.name.trim().slice(0, 300);
    if (!name) { skipped.push("(unnamed task)"); return; }
    if (!isIsoDate(task.dueDate)) { skipped.push(name); return; }
    steps.push({
      key: `new-${index}`,
      name,
      description: task.description.trim().slice(0, 10000),
      days: daysBetween(task.dueDate, startDate),
      roleIds: [...new Set(task.roleIds)],
      category: task.category.trim().slice(0, 80),
      dependencyKeys: [],
    });
  });
  // Biggest "days before Day 1" first = earliest due date first. Stable for ties.
  steps.sort((a, b) => (b.days as number) - (a.days as number));
  return { steps, skipped };
}
