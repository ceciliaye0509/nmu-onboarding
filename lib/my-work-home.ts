// My work as the home page (Nov 30, work set by Cecilia Ye; built Yurun):
// the greeting, today's date written out, and the Next launches table.
// Dates are "YYYY-MM-DD" strings in Pacific time, as everywhere in this app (lib/dates.ts).

import { daysBetween, isIsoDate } from "./dates.ts";

const PACIFIC = "America/Los_Angeles";

/** The hour (0–23) right now in Pacific time. */
export function hourPacific(now: Date = new Date()): number {
  const hour = new Intl.DateTimeFormat("en-US", { timeZone: PACIFIC, hour: "numeric", hourCycle: "h23" }).format(now);
  return Number(hour) % 24;
}

/** "Good morning" before noon, "Good afternoon" until 6 PM, then "Good evening". */
export function greeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** First word of a person's name, for the greeting ("Alex Kim" → "Alex"). */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "";
}

/** "2026-11-30" → "Monday, November 30, 2026". Worked out in UTC so the day never shifts. */
export function longDate(date: string): string {
  if (!isIsoDate(date)) return date;
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

type LaunchProject = { id: string; startDate: string; active: boolean };
type LaunchTask = { projectId: string; status: string };

export type Launch<P> = { project: P; daysAway: number; done: number; total: number };

/**
 * Next launches: active projects whose Day 1 is today or later, earliest first,
 * at most `limit` of them, with how many of their tasks are done.
 * Projects that have already started, or have no Day 1, are left out.
 */
export function nextLaunches<P extends LaunchProject>(projects: P[], tasks: LaunchTask[], today: string, limit = 5): Launch<P>[] {
  return projects
    .filter((p) => p.active && isIsoDate(p.startDate) && p.startDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, limit)
    .map((project) => {
      const own = tasks.filter((t) => t.projectId === project.id);
      return {
        project,
        daysAway: daysBetween(today, project.startDate),
        done: own.filter((t) => t.status === "done").length,
        total: own.length,
      };
    });
}

/** One sentence under the greeting (Nov 30, Cecilia Ye): what needs attention right now. */
export function workSummary(overdue: number, dueSoon: number, days = 7): string {
  const n = (count: number) => `${count} ${count === 1 ? "task" : "tasks"}`;
  if (overdue && dueSoon) return `You have ${n(overdue)} overdue and ${n(dueSoon)} due in the next ${days} days.`;
  if (overdue) return `You have ${n(overdue)} overdue. Nothing else is due in the next ${days} days.`;
  if (dueSoon) return `You have ${n(dueSoon)} due in the next ${days} days. Nothing is overdue.`;
  return `Nothing is overdue or due in the next ${days} days.`;
}
