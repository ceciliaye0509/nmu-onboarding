// Project timeline (Nov 30, Cecilia Ye): one bar per week, from the first task's week
// to the last one (Day 1 and today included when they fall inside), so a project page
// shows where the work piles up on the way to Day 1. Read-only; no new fields.

import { addDays, isIsoDate } from "./dates.ts";
import { weekStart } from "./month-calendar.ts";

export type TimelineWeek = {
  start: string; // the Sunday that starts the week
  done: number;
  overdue: number;
  open: number; // not done and not overdue
};

export type Timeline = {
  weeks: TimelineWeek[];
  most: number; // the largest number of tasks in one week (bar height 100%)
  todayIndex: number; // -1 when today is outside the timeline
  dayOneIndex: number; // -1 when Day 1 is missing or outside the timeline
};

export function projectTimeline(
  tasks: { dueDate: string; status: string }[],
  dayOne: string,
  today: string,
): Timeline | null {
  const dated = tasks.filter((t) => isIsoDate(t.dueDate));
  if (dated.length === 0) return null;
  const dates = dated.map((t) => t.dueDate).sort();
  let first = weekStart(dates[0]);
  let last = weekStart(dates[dates.length - 1]);
  if (isIsoDate(dayOne)) {
    if (weekStart(dayOne) < first) first = weekStart(dayOne);
    if (weekStart(dayOne) > last) last = weekStart(dayOne);
  }
  const weeks: TimelineWeek[] = [];
  for (let start = first; start <= last; start = addDays(start, 7)) {
    weeks.push({ start, done: 0, overdue: 0, open: 0 });
  }
  const index = (date: string) => weeks.findIndex((w) => w.start === weekStart(date));
  for (const task of dated) {
    const week = weeks[index(task.dueDate)];
    if (task.status === "done") week.done += 1;
    else if (task.status === "overdue") week.overdue += 1;
    else week.open += 1;
  }
  return {
    weeks,
    most: Math.max(...weeks.map((w) => w.done + w.overdue + w.open)),
    todayIndex: index(today),
    dayOneIndex: isIsoDate(dayOne) ? index(dayOne) : -1,
  };
}
