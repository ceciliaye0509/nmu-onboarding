import { parseFilterDate } from "./task-filters.ts";

// Dec 1 (Cecilia Ye): an added task is assigned the same way as on the task page, to job
// titles (Work → Assigned Roles), people (Work → Owner) or both, instead of one person.
export type ExtraTaskDraft = { name: string; dueDate: string; category: string; note: string; ownerIds: string[]; roleIds: string[] };

const isId = (id: string) => /^rec[A-Za-z0-9]{14}$/.test(id);

function checkAssignment(ownerIds: string[], roleIds: string[], required: boolean): { ownerIds: string[]; roleIds: string[] } {
  const owners = [...new Set(ownerIds)], roles = [...new Set(roleIds)];
  if (owners.some(id => !isId(id))) throw new Error("Select valid people.");
  if (roles.some(id => !isId(id))) throw new Error("Select valid job titles.");
  if (required && !owners.length && !roles.length) throw new Error("Select at least one job title or person for the task.");
  return { ownerIds: owners, roleIds: roles };
}

type TaskBasics = { name: string; dueDate: string; category: string; note: string };

function checkBasics(input: TaskBasics): TaskBasics {
  const name = input.name.trim(), category = input.category.trim(), note = input.note.trim();
  if (!name || name.length > 300) throw new Error("Task name must contain 1–300 characters.");
  const dueDate = parseFilterDate(input.dueDate);
  if (input.dueDate.trim() && !dueDate) throw new Error("Enter a real due date.");
  if (category.length > 80) throw new Error("Task type can be at most 80 characters.");
  if (note.length > 10000) throw new Error("The initial note can be at most 10000 characters.");
  return { name, dueDate, category, note };
}

/** Validates project-specific work without changing its reusable template. */
export function validateExtraTask(input: ExtraTaskDraft): ExtraTaskDraft {
  return { ...checkBasics(input), ...checkAssignment(input.ownerIds, input.roleIds, true) };
}

export type BulkTaskDraft = { name: string; dueDate: string; category: string; roleIds?: string[] };

/**
 * Validates several template steps added at once. Same rules as one extra task. `shared` is
 * one assignment for all of them; "step" gives each task its step's own job titles, as when
 * a project is created (Task assignment rule 5), so a step without job titles is unassigned.
 */
export function validateExtraTasks(input: BulkTaskDraft[], shared: { ownerIds: string[]; roleIds: string[] } | "step"): ExtraTaskDraft[] {
  if (!Array.isArray(input) || input.length === 0) throw new Error("Tick at least one step to add.");
  if (input.length > 300) throw new Error("Add at most 300 tasks at a time.");
  if (shared !== "step") checkAssignment(shared.ownerIds, shared.roleIds, true);
  return input.map((t) => {
    const base = { name: String(t?.name ?? ""), dueDate: String(t?.dueDate ?? ""), category: String(t?.category ?? ""), note: "" };
    if (shared !== "step") return validateExtraTask({ ...base, ...shared });
    const roleIds = Array.isArray(t?.roleIds) ? t.roleIds.map(String) : [];
    return { ...checkBasics(base), ...checkAssignment([], roleIds, false) };
  });
}

/** Drops tasks whose name already exists in the project (case-insensitive). */
export function dropExistingNames(drafts: ExtraTaskDraft[], existingNames: string[]): { toAdd: ExtraTaskDraft[]; skipped: number } {
  const have = new Set(existingNames.map((n) => n.trim().toLowerCase()));
  const toAdd = drafts.filter((d) => !have.has(d.name.toLowerCase()));
  return { toAdd, skipped: drafts.length - toAdd.length };
}
