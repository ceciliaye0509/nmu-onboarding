// Month calendar page (/calendar, Nov 24, Bonnie): which days a month grid shows
// and which tasks go on each day. Dates are "YYYY-MM-DD" strings, as everywhere
// in this app (lib/dates.ts); months are "YYYY-MM".

import { addDays, isIsoDate } from "./dates.ts";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Returns true if the value looks like "YYYY-MM" with a real month. */
export function isMonth(value: string): boolean {
  if (!/^\d{4}-\d{2}$/.test(value)) return false;
  const month = Number(value.slice(5, 7));
  return month >= 1 && month <= 12;
}

/** The month a page shows: the one in the link if valid, otherwise today's month. */
export function chooseMonth(requested: string | undefined, today: string): string {
  return requested && isMonth(requested) ? requested : today.slice(0, 7);
}

/** "2026-11" → "2026-12" (step = 1) or "2026-10" (step = -1). */
export function shiftMonth(month: string, step: number): string {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + step;
  const year = Math.floor(index / 12);
  return `${String(year).padStart(4, "0")}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/** "2026-11" → "November 2026". */
export function monthTitle(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

/** Day of the week for a date, 0 = Sunday … 6 = Saturday. */
export function weekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * The days a month grid shows, as weeks of seven dates from Sunday to Saturday.
 * The first week starts on the Sunday on or before the 1st, and the last week ends
 * on the Saturday on or after the last day, so a month has 4 to 6 weeks.
 */
export function monthWeeks(month: string): string[][] {
  const first = `${month}-01`;
  const last = addDays(`${shiftMonth(month, 1)}-01`, -1);
  let day = addDays(first, -weekday(first));
  const weeks: string[][] = [];
  while (day <= last) {
    const week: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      week.push(day);
      day = addDays(day, 1);
    }
    weeks.push(week);
  }
  return weeks;
}

/**
 * Tasks grouped by due date, for the dates from `from` to `to` (both included).
 * Tasks without a due date are left out. Each day lists overdue tasks first, then
 * open tasks, then done ones, and by name within each group.
 */
export function tasksByDay<T extends { dueDate: string; name: string; status: string }>(
  tasks: T[],
  from: string,
  to: string,
): Map<string, T[]> {
  const order = (status: string) => (status === "overdue" ? 0 : status === "done" ? 2 : 1);
  const days = new Map<string, T[]>();
  for (const task of tasks) {
    if (!isIsoDate(task.dueDate) || task.dueDate < from || task.dueDate > to) continue;
    const list = days.get(task.dueDate) || [];
    list.push(task);
    days.set(task.dueDate, list);
  }
  for (const list of days.values()) {
    list.sort((a, b) => order(a.status) - order(b.status) || a.name.localeCompare(b.name));
  }
  return days;
}

/** The Sunday on or before a date: the first day of its calendar week. */
export function weekStart(date: string): string {
  return addDays(date, -weekday(date));
}

/**
 * Day 1 markers (Nov 30, Cecilia Ye): the projects whose Day 1 falls between `from`
 * and `to` (both included), grouped by date. Each task is due a number of days
 * before Day 1, so the calendar shows Day 1 next to the tasks that lead up to it.
 */
export function dayOnesByDay<P extends { startDate: string }>(projects: P[], from: string, to: string): Map<string, P[]> {
  const days = new Map<string, P[]>();
  for (const project of projects) {
    if (!isIsoDate(project.startDate) || project.startDate < from || project.startDate > to) continue;
    days.set(project.startDate, [...(days.get(project.startDate) || []), project]);
  }
  return days;
}

// ASSUMPTION: a week counts as busy when at least this many open tasks are due in it
// (Nov 30, Cecilia Ye; the number is ours, not NMU's: see docs/open-questions.md).
// With NonYMCA's 141 steps, one launch on its own has about 5 tasks in a normal week.
export const BUSY_WEEK_OPEN_TASKS = 10;

export type WeekLoad = { open: number; projects: number; busy: boolean };

/**
 * "Busy week" (Nov 30, Cecilia Ye): how many open (not done) tasks are due in the
 * week from `start` (a Sunday) and in how many projects. Weeks that are already over
 * are never busy: the point is to see a crunch coming, not to repeat what is overdue.
 */
export function weekLoad<T extends { dueDate: string; status: string; projectId: string }>(
  tasks: T[],
  start: string,
  today: string,
): WeekLoad {
  const end = addDays(start, 6);
  const open = tasks.filter((t) => t.status !== "done" && isIsoDate(t.dueDate) && t.dueDate >= start && t.dueDate <= end);
  const projects = new Set(open.map((t) => t.projectId)).size;
  return { open: open.length, projects, busy: end >= today && open.length >= BUSY_WEEK_OPEN_TASKS };
}
