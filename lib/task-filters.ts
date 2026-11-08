import { isRealDate } from "./task-generation.ts";
export type TaskFilterValues = { program: string; state: string; city: string; category: string; from: string; through: string };
export const EMPTY_TASK_FILTERS: TaskFilterValues = { program: "", state: "", city: "", category: "", from: "", through: "" };
export type FilterableTask = { program: string; state: string; city: string; category: string; dueDate: string };
/** English date input, with explicit US ordering and ISO date-only output. */
export function parseFilterDate(text: string): string {
  const value = text.trim();
  if (isRealDate(value)) return value;
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (!match) return "";
  const iso = `${match[3]}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}`;
  return isRealDate(iso) ? iso : "";
}
export function taskFilterError(filters: TaskFilterValues): string {
  const from = parseFilterDate(filters.from), through = parseFilterDate(filters.through);
  if ((filters.from.trim() && !from) || (filters.through.trim() && !through)) return "Enter dates in MM/DD/YYYY format, for example 11/06/2026.";
  if (from && through && from > through) return "Due from must be on or before Due through.";
  return "";
}
export function filterTasks<T extends FilterableTask>(tasks: T[], filters: TaskFilterValues): T[] {
  if (taskFilterError(filters)) return [];
  const from = parseFilterDate(filters.from), through = parseFilterDate(filters.through);
  const matches = (actual: string, expected: string) => !expected || (expected === "__none__" ? !actual : actual === expected);
  return tasks.filter(task =>
    matches(task.program, filters.program) && matches(task.state, filters.state) &&
    matches(task.city, filters.city) && matches(task.category, filters.category) &&
    (!(from || through) || (isRealDate(task.dueDate) && (!from || task.dueDate >= from) && (!through || task.dueDate <= through))),
  );
}
