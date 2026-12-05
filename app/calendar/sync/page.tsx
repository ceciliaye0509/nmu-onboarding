import Link from "next/link";

import { requireViewer, isAssigned } from "@/lib/access";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { isEmail } from "@/lib/calendar-sync";
import { isIsoDate } from "@/lib/dates";
import { plural } from "@/lib/plural";
import { calendarDelegation, calendarServiceEmail, calendarSyncConfigured } from "@/lib/google/sync-calendars";
import LoadError from "../../_components/load-error";
import SyncForm from "./sync-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calendar sync" };

const SETUP_GUIDE = "https://github.com/ceciliaye0509/nmu-onboarding/blob/main/docs/google-calendar-setup.md";

// Google Calendar sync (Admin only, Nov 19, Bonnie; compacted Nov 29). One status
// line, the people who get calendar events, and "Sync calendars now". How the sync
// works and the setup steps are in docs/google-calendar-setup.md (the Setup guide
// link); the rules are in lib/calendar-sync.ts.
export default async function CalendarSyncPage() {
  let data;
  try {
    data = await loadAppData();
  } catch (loadError) {
    return <LoadError error={loadError} />;
  }
  const viewer = await requireViewer(data.users);
  if (viewer.userType !== "Admin") {
    return <main><h2>Calendar sync</h2><p>Only Admins can manage the calendar sync.</p></main>;
  }

  const configured = calendarSyncConfigured();
  const delegation = calendarDelegation();
  const serviceEmail = calendarServiceEmail();
  const people = data.users
    .filter((u) => u.active && u.userType)
    .map((u) => ({ ...u, taskCount: data.tasks.filter((t) => isIsoDate(t.dueDate) && isAssigned(u, t)).length }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const noEmail = people.filter((p) => !isEmail(p.email)).length;
  const withCalendar = people.length - noEmail;

  return <main>
    <h2>Calendar sync</h2>
    <p className="sync-status">
      {configured
        ? <span className="badge badge-done">On</span>
        : <span className="badge badge-overdue">Off</span>}
      <span>
        {!configured && <>Not set up: the app&apos;s Google key (GOOGLE_SERVICE_ACCOUNT_JSON) is missing, so task pages show an Add to Google Calendar button instead.</>}
        {configured && delegation && <>Tasks go on the Google Calendars of {plural(withCalendar, "person", "people")} through NMU&apos;s Google Workspace. Nobody needs to share anything.</>}
        {configured && !delegation && <>Tasks go on the Google Calendars of {plural(withCalendar, "person", "people")}. Each person shares their calendar once with <code>{serviceEmail}</code> (Make changes to events).</>}
        {noEmail > 0 && <> {plural(noEmail, "person", "people")} without an email get{noEmail === 1 ? "s" : ""} none.</>}
        {" "}<a href={SETUP_GUIDE} target="_blank" rel="noreferrer">Setup guide</a>
      </span>
    </p>

    <table className="sync-people">
      <thead><tr><th>Person</th><th>Access</th><th>Google Calendar (email)</th><th className="num">Tasks with a due date</th></tr></thead>
      <tbody>
        {people.map((p) => <tr key={p.id}>
          <td>{p.name}</td>
          <td>{p.userType}</td>
          <td>{isEmail(p.email) ? p.email : <span className="text-overdue">No email: <Link href="/users">add one in Users</Link></span>}</td>
          <td className="num">{p.taskCount}</td>
        </tr>)}
      </tbody>
    </table>

    <SyncForm disabled={!configured} />
  </main>;
}
