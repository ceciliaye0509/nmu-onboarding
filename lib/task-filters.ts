import { addDays } from "./dates.ts";
import { isRealDate } from "./task-generation.ts";

/**
 * Quick due-date choices above the filters (Nov 11, Cecilia Ye). "overdue" shows only
 * overdue open tasks; "custom" uses the typed From / To dates.
 */
export type DatePreset = "all" | "overdue" | "today" | "week" | "month" | "custom";
export type TaskFilterValues = { program: string; state: string; city: string; category: string; from: string; through: string; dates?: DatePreset };
export const EMPTY_TASK_FILTERS: TaskFilterValues = { program: "", state: "", city: "", category: "", from: "", through: "", dates: "all" };
export type FilterableTask = { program: string; state: string; city: string; category: string; dueDate: string; status?: string };

/**
 * The date range for a quick choice, from today's Pacific date ("YYYY-MM-DD").
 * ASSUMPTION (Nov 10, Cecilia Ye): a week runs Monday to Sunday, and "This month"
 * is the calendar month. See docs/open-questions.md.
 */
export function presetRange(preset: DatePreset, today: string): { from: string; through: string } | null {
  if (preset === "today") return { from: today, through: today };
  if (preset === "week") {
    const [y, m, d] = today.split("-").map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
    const monday = addDays(today, -((weekday + 6) % 7));
    return { from: monday, through: addDays(monday, 6) };
  }
  if (preset === "month") {
    const [y, m] = today.split("-").map(Number);
    const first = `${y}-${String(m).padStart(2, "0")}-01`;
    const nextFirst = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
    return { from: first, through: addDays(nextFirst, -1) };
  }
  return null;
}
const isPreset = (filters: TaskFilterValues) => filters.dates === "overdue" || filters.dates === "today" || filters.dates === "week" || filters.dates === "month";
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
  if (isPreset(filters)) return "";
  const from = parseFilterDate(filters.from), through = parseFilterDate(filters.through);
  if ((filters.from.trim() && !from) || (filters.through.trim() && !through)) return "Enter dates in MM/DD/YYYY format, for example 11/06/2026.";
  if (from && through && from > through) return "Due from must be on or before Due through.";
  return "";
}
/**
 * `today` is needed only for Today, This week and This month.
 * ASSUMPTION (Nov 11, Cecilia Ye): those three show exactly their range, so a pile of
 * overdue tasks never pushes this week's to-do list down. Overdue tasks have their
 * own "Overdue" choice instead. See docs/open-questions.md.
 */
export function filterTasks<T extends FilterableTask>(tasks: T[], filters: TaskFilterValues, today = ""): T[] {
  if (taskFilterError(filters)) return [];
  const range = isPreset(filters) && isRealDate(today) ? presetRange(filters.dates!, today) : null;
  const from = range ? range.from : isPreset(filters) ? "" : parseFilterDate(filters.from);
  const through = range ? range.through : isPreset(filters) ? "" : parseFilterDate(filters.through);
  const overdueOnly = filters.dates === "overdue";
  const matches = (actual: string, expected: string) => !expected || (expected === "__none__" ? !actual : actual === expected);
  return tasks.filter(task =>
    matches(task.program, filters.program) && matches(task.state, filters.state) &&
    matches(task.city, filters.city) && matches(task.category, filters.category) &&
    (!overdueOnly || task.status === "overdue") &&
    (!(from || through) || (isRealDate(task.dueDate) && (!from || task.dueDate >= from) && (!through || task.dueDate <= through))),
  );
}
