import "server-only";

import { after } from "next/server";

import { loadAppDataFresh } from "@/lib/airtable/load-app-data";
import { diffCalendar, planCalendars, sourceTag, usersMissingEmail, type CalendarPlan } from "@/lib/calendar-sync";
import { accessToken, createEvent, deleteEvent, listAppEvents, putEvent, serviceAccount, type ServiceAccount } from "./calendar-api";

// Runs the Google Calendar sync: reads every task from Airtable, works out what
// each person's calendar should show (lib/calendar-sync.ts) and changes only
// what differs. Running it again changes nothing, so it is safe to run after
// every change and from the "Sync calendars now" button.

export type CalendarResult = {
  calendarId: string;
  people: string[];
  created: number;
  updated: number;
  removed: number;
  unchanged: number;
  error?: string;
};

export type CalendarSyncReport = {
  finishedAt: string;
  results: CalendarResult[];
  missingEmail: string[]; // names of people who have dated tasks but no email
  error?: string;
};

export function calendarSyncConfigured(): boolean {
  return serviceAccount() !== null && Boolean(process.env.AIRTABLE_BASE_ID);
}

/** The service account's email, which people share their calendar with. */
export function calendarServiceEmail(): string {
  return serviceAccount()?.clientEmail || "";
}

export function calendarDelegation(): boolean {
  return serviceAccount()?.delegation ?? false;
}

/** The app's address for the link in each event. */
function appUrl(): string {
  return process.env.APP_URL || process.env.URL || "http://localhost:3000";
}

/** Runs `work` on every item, at most `limit` at a time. */
async function eachLimited<T>(items: T[], limit: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) await work(items[next++]);
  });
  await Promise.all(runners);
}

async function syncOne(account: ServiceAccount, source: string, plan: CalendarPlan): Promise<CalendarResult> {
  const result: CalendarResult = { calendarId: plan.calendarId, people: plan.people, created: 0, updated: 0, removed: 0, unchanged: 0 };
  try {
    // With delegation the app acts as the person and writes to their main calendar.
    const token = await accessToken(account, account.delegation ? plan.calendarId : undefined);
    const calendarId = account.delegation ? "primary" : plan.calendarId;
    const existing = await listAppEvents(token, calendarId, source);
    const changes = diffCalendar(plan.events, existing);
    result.unchanged = changes.unchanged;
    await eachLimited(changes.create, 4, async (event) => { await createEvent(token, calendarId, event); result.created += 1; });
    await eachLimited(changes.update, 4, async (event) => { await putEvent(token, calendarId, event); result.updated += 1; });
    await eachLimited(changes.remove, 4, async (id) => { await deleteEvent(token, calendarId, id); result.removed += 1; });
  } catch (error) {
    result.error = error instanceof Error ? error.message : "Unknown error.";
  }
  return result;
}

async function runSync(): Promise<CalendarSyncReport> {
  const account = serviceAccount();
  const baseId = process.env.AIRTABLE_BASE_ID || "";
  const finishedAt = () => new Date().toISOString();
  if (!account || !baseId) return { finishedAt: finishedAt(), results: [], missingEmail: [], error: "Calendar sync is not set up (GOOGLE_SERVICE_ACCOUNT_JSON is missing)." };

  const data = await loadAppDataFresh();
  const source = sourceTag(baseId);
  const plans = planCalendars(data.users, data.tasks, { source, appUrl: appUrl() });
  const results: CalendarResult[] = [];
  await eachLimited(plans, 3, async (plan) => { results.push(await syncOne(account, source, plan)); });
  results.sort((a, b) => a.calendarId.localeCompare(b.calendarId));
  return { finishedAt: finishedAt(), results, missingEmail: usersMissingEmail(data.users, data.tasks).map((u) => u.name) };
}

// One sync at a time. A change made while a sync is running asks for one more
// run afterwards, so the last change is never missed.
let running: Promise<CalendarSyncReport> | null = null;
let again = false;

export async function syncGoogleCalendars(): Promise<CalendarSyncReport> {
  if (running) {
    // The running sync checks `again` before it finishes, so it includes this change.
    again = true;
    return running;
  }
  running = (async () => {
    try {
      let report = await runSync();
      while (again) {
        again = false;
        report = await runSync();
      }
      return report;
    } finally {
      running = null;
    }
  })();
  return running;
}

/**
 * Call after a change that can affect calendars (task done or reopened, task
 * details, new tasks or projects, Day 1, deleted projects, users). The sync
 * runs after the page has been sent, so nobody waits for Google. Errors are
 * only logged; an Admin can see them with "Sync calendars now".
 */
export function scheduleCalendarSync(): void {
  if (!calendarSyncConfigured()) return;
  after(async () => {
    // Let the next page read Airtable first (Airtable allows ~5 requests per second).
    await new Promise((resolve) => setTimeout(resolve, 1500));
    try {
      const report = await syncGoogleCalendars();
      const failed = report.results.filter((r) => r.error);
      if (report.error || failed.length) console.error("Calendar sync problems:", report.error || failed.map((r) => `${r.calendarId}: ${r.error}`).join("; "));
    } catch (error) {
      console.error("Calendar sync failed:", error);
    }
  });
}
