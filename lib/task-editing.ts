import { parseFilterDate } from "./task-filters.ts";
export type TaskEditDraft = { name: string; dueDate: string; category: string; replaceAssignments: boolean; ownerIds: string[] };
export function validateTaskEdit(input: TaskEditDraft): TaskEditDraft {
  const name = input.name.trim(), category = input.category.trim();
  if (!name || name.length > 300) throw new Error("Task name must contain 1–300 characters.");
  const dueDate = parseFilterDate(input.dueDate);
  if (input.dueDate.trim() && !dueDate) throw new Error("Enter a real due date in MM/DD/YYYY format.");
  if (category.length > 80) throw new Error("Task type can be at most 80 characters.");
  const ownerIds = [...new Set(input.ownerIds)];
  if (input.replaceAssignments && (!ownerIds.length || ownerIds.some(id => !/^rec[A-Za-z0-9]{14}$/.test(id)))) throw new Error("Select at least one valid owner when replacing assignments.");
  return { name, dueDate, category, replaceAssignments: input.replaceAssignments, ownerIds: input.replaceAssignments ? ownerIds : [] };
}
