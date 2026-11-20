// Automatic Google Calendar sync (Nov 19, Bonnie; NMU asked on Nov 18 for
// tasks to appear on their calendars by themselves instead of adding each one).
//
// This file only calculates. It never talks to Google or Airtable, so
// `npm test` can check it (see calendar-sync.test.ts). The Google calls are in
// lib/google/, and docs/google-calendar-setup.md explains the setup.
//
// The rules:
// - Each active person with an email gets every task assigned to them (Owner,
//   Assigned Roles or Assigned User Type, the same rule as My work) that has a
//   due date, as an all-day event on the due date in their own Google Calendar.
// - Google Calendar emails the person 7 days before and on the due date.
// - Done tasks stay on the calendar with "✓" in front of the title, and no reminders.
// - When a task's date, name, project or people change, its event changes too;
//   when it is no longer assigned to someone, or is deleted, the event is removed.
// - The app only touches events it created itself (marked with nmuSource).

import { createHash } from "node:crypto";

import { addDays, isIsoDate } from "./dates.ts";
import { isAssigned, type PermissionTask, type PermissionUser } from "./permissions.ts";

export type SyncUser = PermissionUser & { name: string; email: string };

export type SyncTask = PermissionTask & {
  id: string;
  name: string;
  dueDate: string; // "YYYY-MM-DD" or ""
  completedDate: string;
  projectName: string;
  program: string;
  city: string;
  state: string;
};

// Email reminders (Nov 19, Team 5): Google Calendar emails the person 7 days
// before the due date and on the due date, as CLAUDE.md asks for reminder
// emails. An all-day event starts at 12 AM on the due date and Google counts
// reminders back from there, so 9,540 minutes = 9 AM seven days before and
// 0 = 12 AM on the due date (in the person's calendar time zone).
// Done tasks get no reminders.
export const REMINDER_MINUTES = [7 * 24 * 60 - 9 * 60, 0];

export type CalendarEvent = {
  id: string;
  summary: string;
  description: string;
  start: { date: string };
  end: { date: string };
  transparency: "transparent"; // shows as "free", so tasks do not block meetings
  reminders: { useDefault: false; overrides: { method: "email"; minutes: number }[] };
  extendedProperties: { private: { nmuSource: string; nmuTask: string; nmuHash: string } };
};

/** One Google Calendar to keep in sync, and the people whose tasks go on it. */
export type CalendarPlan = {
  calendarId: string; // the person's email (their main Google Calendar)
  people: string[];
  events: CalendarEvent[];
};

export type ExistingEvent = { id: string; hash: string };

export type CalendarChanges = {
  create: CalendarEvent[];
  update: CalendarEvent[];
  remove: string[]; // event IDs
  unchanged: number;
};

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

/**
 * The same task always gets the same event ID, so syncing twice never makes a
 * copy. Google allows only 0-9 and a-v in event IDs; hex digits are a subset.
 * `source` (the Airtable base ID) keeps the test base and NMU's real base apart.
 */
export function eventIdFor(source: string, taskId: string): string {
  return `nmu${sha256(`${source}:${taskId}`).slice(0, 32)}`;
}

/** A short marker for "where the events came from", safe to use in a Google search parameter. */
export function sourceTag(baseId: string): string {
  return `nmu-${sha256(baseId).slice(0, 12)}`;
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function calendarIdFor(user: Pick<SyncUser, "email">): string {
  return user.email.trim().toLowerCase();
}

function locationLine(task: SyncTask): string {
  const place = [task.city, task.state].filter(Boolean).join(", ");
  return [task.program, place].filter(Boolean).join(" · ");
}

/** The calendar event for one task. `appUrl` is the app's address, for the link back. */
export function buildEvent(task: SyncTask, options: { source: string; appUrl: string }): CalendarEvent {
  const done = Boolean(task.completedDate);
  const summary = `${done ? "✓ " : ""}NMU: ${task.name}`;
  const location = locationLine(task);
  const lines = [
    "NMU onboarding task",
    task.projectName ? `Project: ${task.projectName}` : "",
    location ? `Location: ${location}` : "",
    done ? `Done on ${task.completedDate.slice(0, 10)}` : "",
    options.appUrl ? `Open the task: ${options.appUrl.replace(/\/$/, "")}/tasks/${task.id}` : "",
  ].filter(Boolean);
  const description = [
    ...lines,
    "",
    "Added by the NMU Onboarding app, which keeps it up to date. Change the task in the app: edits made here in Google Calendar are replaced at the next sync.",
  ].join("\n");
  const start = { date: task.dueDate };
  const end = { date: addDays(task.dueDate, 1) }; // all-day events end on the next day
  const reminders = {
    useDefault: false as const,
    overrides: done ? [] : REMINDER_MINUTES.map((minutes) => ({ method: "email" as const, minutes })),
  };
  const hash = sha256(JSON.stringify({ summary, description, start, end, reminders })).slice(0, 16);
  return {
    id: eventIdFor(options.source, task.id),
    summary,
    description,
    start,
    end,
    transparency: "transparent",
    reminders,
    extendedProperties: { private: { nmuSource: options.source, nmuTask: task.id, nmuHash: hash } },
  };
}

/**
 * Which events every calendar should have. Every user with an email gets a
 * plan, even inactive ones (with no events), so their old events are removed.
 * Two users with the same email share one calendar.
 */
export function planCalendars(
  users: SyncUser[],
  tasks: SyncTask[],
  options: { source: string; appUrl: string },
): CalendarPlan[] {
  const dated = tasks.filter((t) => isIsoDate(t.dueDate));
  const plans = new Map<string, { people: string[]; events: Map<string, CalendarEvent> }>();
  for (const user of users) {
    if (!isEmail(user.email)) continue;
    const calendarId = calendarIdFor(user);
    const plan = plans.get(calendarId) || { people: [], events: new Map<string, CalendarEvent>() };
    plans.set(calendarId, plan);
    plan.people.push(user.name);
    if (user.active === false || !user.userType) continue;
    for (const task of dated) {
      if (!isAssigned(user, task)) continue;
      const event = buildEvent(task, options);
      plan.events.set(event.id, event);
    }
  }
  return [...plans.entries()]
    .map(([calendarId, plan]) => ({ calendarId, people: plan.people, events: [...plan.events.values()] }))
    .sort((a, b) => a.calendarId.localeCompare(b.calendarId));
}

/** What to change in one calendar so it matches the plan. */
export function diffCalendar(wanted: CalendarEvent[], existing: ExistingEvent[]): CalendarChanges {
  const have = new Map(existing.map((e) => [e.id, e.hash]));
  const wantedIds = new Set(wanted.map((e) => e.id));
  const create: CalendarEvent[] = [];
  const update: CalendarEvent[] = [];
  let unchanged = 0;
  for (const event of wanted) {
    if (!have.has(event.id)) create.push(event);
    else if (have.get(event.id) !== event.extendedProperties.private.nmuHash) update.push(event);
    else unchanged += 1;
  }
  const remove = existing.filter((e) => !wantedIds.has(e.id)).map((e) => e.id);
  return { create, update, remove, unchanged };
}

/** Users who would get calendar events but have no usable email yet. */
export function usersMissingEmail(users: SyncUser[], tasks: SyncTask[]): SyncUser[] {
  return users.filter((u) => u.active !== false && u.userType && !isEmail(u.email) &&
    tasks.some((t) => isIsoDate(t.dueDate) && isAssigned(u, t)));
}
