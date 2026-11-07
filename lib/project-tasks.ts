import { parseFilterDate } from "./task-filters.ts";

export type ExtraTaskDraft = { name: string; dueDate: string; category: string; note: string; ownerId: string };

/** Validates project-specific work without changing its reusable template. */
export function validateExtraTask(input: ExtraTaskDraft): ExtraTaskDraft {
  const name = input.name.trim(), category = input.category.trim(), note = input.note.trim();
  if (!name || name.length > 300) throw new Error("Task name must contain 1–300 characters.");
  const dueDate = parseFilterDate(input.dueDate);
  if (input.dueDate.trim() && !dueDate) throw new Error("Enter a real due date in MM/DD/YYYY format.");
  if (category.length > 80) throw new Error("Task type can be at most 80 characters.");
  if (note.length > 10000) throw new Error("The initial note can be at most 10000 characters.");
  if (!/^rec[A-Za-z0-9]{14}$/.test(input.ownerId)) throw new Error("Choose a task owner.");
  return { name, dueDate, category, note, ownerId: input.ownerId };
}

export type BulkTaskDraft = { name: string; dueDate: string; category: string };

/** Validates several template steps added at once. Same rules as one extra task, one shared owner. */
export function validateExtraTasks(input: BulkTaskDraft[], ownerId: string): ExtraTaskDraft[] {
  if (!Array.isArray(input) || input.length === 0) throw new Error("Tick at least one step to add.");
  if (input.length > 300) throw new Error("Add at most 300 tasks at a time.");
  return input.map((t) => validateExtraTask({ name: String(t?.name ?? ""), dueDate: String(t?.dueDate ?? ""), category: String(t?.category ?? ""), note: "", ownerId }));
}

/** Drops tasks whose name already exists in the project (case-insensitive). */
export function dropExistingNames(drafts: ExtraTaskDraft[], existingNames: string[]): { toAdd: ExtraTaskDraft[]; skipped: number } {
  const have = new Set(existingNames.map((n) => n.trim().toLowerCase()));
  const toAdd = drafts.filter((d) => !have.has(d.name.toLowerCase()));
  return { toAdd, skipped: drafts.length - toAdd.length };
}
