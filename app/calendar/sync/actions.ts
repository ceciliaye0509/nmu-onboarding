"use server";

import { freshViewerAndUsers } from "@/lib/airtable/authorization";
import { syncGoogleCalendars, type CalendarSyncReport } from "@/lib/google/sync-calendars";

export type SyncState = { report?: CalendarSyncReport; error?: string };

/** "Sync calendars now" (Admin only). Safe to repeat: it only changes what differs. */
export async function syncCalendarsNow(_previous: SyncState, _form: FormData): Promise<SyncState> {
  try {
    const { viewer } = await freshViewerAndUsers();
    if (viewer.userType !== "Admin") throw new Error("Only an Admin can run the calendar sync.");
    return { report: await syncGoogleCalendars() };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The calendar sync failed." };
  }
}
