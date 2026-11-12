// "Add to Google Calendar" link for a task (Nov 11, Carmen; NMU asked on Nov 6
// to see tasks on their calendar). The link only opens Google Calendar's own
// "new event" page with the details filled in; the person checks it and clicks
// Save in their own Google account. The app never connects to Google here.
//
// The saved event is a copy: if the due date changes later (for example when
// Day 1 moves), the calendar event does not change by itself.
// Pure: no network calls, so npm test can check it.

import { addDays } from "./dates.ts";
import { isRealDate } from "./task-generation.ts";

export type CalendarTask = {
  name: string;
  dueDate: string; // "YYYY-MM-DD" or ""
  projectName: string;
  taskUrl: string; // full address of the task page in the app
};

/** Google Calendar link for an all-day event on the due date, or "" if the task has no due date. */
export function googleCalendarUrl(task: CalendarTask): string {
  if (!isRealDate(task.dueDate)) return "";
  const day = (date: string) => date.replaceAll("-", "");
  // All-day events end on the next day (the end date is exclusive).
  const dates = `${day(task.dueDate)}/${day(addDays(task.dueDate, 1))}`;
  const details = [
    "NMU onboarding task",
    task.projectName && `Project: ${task.projectName}`,
    task.taskUrl && `Open the task: ${task.taskUrl}`,
  ].filter(Boolean).join("\n");
  const params = new URLSearchParams({ action: "TEMPLATE", text: task.name, dates, details });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
