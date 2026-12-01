// Launch check (Nov 30, Cecilia Ye): while an Admin picks Day 1 (Create a project, or
// Edit project details), show how the project's open tasks land on top of the other
// active projects' open tasks, week by week, before anything is saved. The headline is
// the heaviest week: one NonYMCA project alone peaks at 22 tasks (the 22 steps due 112
// days before Day 1), so a higher number means launches pile up, and it falls as Day 1
// moves away from other launches. A count of busy weeks barely changed between dates,
// because one project's tasks already fill many weeks. Weeks and the busy number are
// the calendar's (lib/month-calendar.ts). Read-only; it suggests no dates itself
// (timing suggestions are out of scope in CLAUDE.md).

import { addDays, isIsoDate } from "./dates.ts";
import { BUSY_WEEK_OPEN_TASKS, weekStart } from "./month-calendar.ts";

export type OtherTask = { dueDate: string; projectId: string; projectLabel: string };

export type LaunchWeek = {
  start: string; // Sunday
  mine: number; // this project's open tasks due that week
  others: { label: string; count: number }[]; // other projects, most tasks first
  total: number;
  busy: boolean;
};

export type LaunchCheck = {
  weeks: LaunchWeek[]; // weeks from this week on in which this project has tasks, in date order
  heaviest: LaunchWeek[]; // the 3 weeks with the most open tasks, most first
  busiest: LaunchWeek | null; // heaviest[0]
  alreadyOverdue: number; // this project's tasks whose due date would be before today
};

/**
 * `myDates`: the due dates this project's open tasks would have with the Day 1 being
 * tried. `others`: the open tasks of every other active project.
 */
export function launchCheck(myDates: string[], others: OtherTask[], today: string): LaunchCheck {
  const thisWeek = weekStart(today);
  const dated = myDates.filter(isIsoDate);
  const alreadyOverdue = dated.filter((d) => d < today).length;
  const mineByWeek = new Map<string, number>();
  for (const date of dated) {
    const start = weekStart(date);
    if (start < thisWeek) continue; // weeks that are over cannot be planned any more
    mineByWeek.set(start, (mineByWeek.get(start) || 0) + 1);
  }
  const weeks: LaunchWeek[] = [...mineByWeek.keys()].sort().map((start) => {
    const end = addDays(start, 6);
    const counts = new Map<string, number>();
    for (const task of others) {
      if (!isIsoDate(task.dueDate) || task.dueDate < start || task.dueDate > end) continue;
      counts.set(task.projectLabel, (counts.get(task.projectLabel) || 0) + 1);
    }
    const otherList = [...counts].map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    const mine = mineByWeek.get(start)!;
    const total = mine + otherList.reduce((sum, o) => sum + o.count, 0);
    return { start, mine, others: otherList, total, busy: total >= BUSY_WEEK_OPEN_TASKS };
  });
  const heaviest = [...weeks].sort((a, b) => b.total - a.total || a.start.localeCompare(b.start)).slice(0, 3);
  return { weeks, heaviest, busiest: heaviest[0] || null, alreadyOverdue };
}

/** "Dec 20–26" or "Dec 27 – Jan 2", for a week starting on `start`. */
export function weekRange(start: string): string {
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const end = addDays(start, 6);
  const [, m1, d1] = start.split("-").map(Number);
  const [, m2, d2] = end.split("-").map(Number);
  return m1 === m2 ? `${MONTHS[m1 - 1]} ${d1}–${d2}` : `${MONTHS[m1 - 1]} ${d1} – ${MONTHS[m2 - 1]} ${d2}`;
}
