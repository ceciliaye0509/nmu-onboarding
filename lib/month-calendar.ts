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
function weekday(date: string): number {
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
