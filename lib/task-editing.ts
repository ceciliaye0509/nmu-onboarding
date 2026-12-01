import { parseFilterDate } from "./task-filters.ts";
// roleIds (Nov 30, Cecilia Ye): an Admin can assign a task to job titles as well as people.
export type TaskEditDraft = { name: string; dueDate: string; category: string; replaceAssignments: boolean; ownerIds: string[]; roleIds?: string[] };
export function validateTaskEdit(input: TaskEditDraft): TaskEditDraft {
  const name = input.name.trim(), category = input.category.trim();
  if (!name || name.length > 300) throw new Error("Task name must contain 1–300 characters.");
  const dueDate = parseFilterDate(input.dueDate);
  if (input.dueDate.trim() && !dueDate) throw new Error("Pick a real due date from the calendar.");
  if (category.length > 80) throw new Error("Task type can be at most 80 characters.");
  const ownerIds = [...new Set(input.ownerIds)];
  const roleIds = [...new Set(input.roleIds || [])];
  const isId = (id: string) => /^rec[A-Za-z0-9]{14}$/.test(id);
  if (input.replaceAssignments && !ownerIds.length && !roleIds.length) throw new Error("Select at least one job title or person when changing who the task is assigned to.");
  if (input.replaceAssignments && ownerIds.some(id => !isId(id))) throw new Error("Select at least one valid owner when replacing assignments.");
  if (input.replaceAssignments && roleIds.some(id => !isId(id))) throw new Error("Select valid job titles.");
  return { name, dueDate, category, replaceAssignments: input.replaceAssignments, ownerIds: input.replaceAssignments ? ownerIds : [], roleIds: input.replaceAssignments ? roleIds : [] };
}
