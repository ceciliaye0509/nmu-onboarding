import { getViewer, isAssigned } from "@/lib/access";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { isEmail } from "@/lib/calendar-sync";
import { isIsoDate } from "@/lib/dates";
import { calendarDelegation, calendarServiceEmail, calendarSyncConfigured } from "@/lib/google/sync-calendars";
import LoadError from "../../_components/load-error";
import SyncForm from "./sync-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calendar sync" };

// Google Calendar sync (Admin only, Nov 19, Bonnie). Shows who gets calendar
// events, what each person needs to do once, and a "Sync calendars now" button.
// The rules are in lib/calendar-sync.ts; setup is in docs/google-calendar-setup.md.
export default async function CalendarSyncPage() {
  let data;
  try {
    data = await loadAppData();
  } catch (loadError) {
    return <LoadError error={loadError} />;
  }
  const viewer = await getViewer(data.users);
  if (viewer?.userType !== "Admin") {
    return <main><h2>Calendar sync</h2><p>Only Admins can manage the calendar sync.</p></main>;
  }

  const configured = calendarSyncConfigured();
  const delegation = calendarDelegation();
  const serviceEmail = calendarServiceEmail();
  const people = data.users
    .filter((u) => u.active && u.userType)
    .map((u) => ({ ...u, taskCount: data.tasks.filter((t) => isIsoDate(t.dueDate) && isAssigned(u, t)).length }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return <main>
    <h2>Calendar sync</h2>
    <p>
      Every task with a due date goes on the Google Calendar of each person it is assigned to, as an all-day
      event on the due date. When a task&apos;s due date, name or people change, or Day 1 moves, the event moves
      with it. Done tasks stay on the calendar with a ✓. Tasks without a due date are not added.
    </p>

    {!configured && <p className="notice">
      Calendar sync is not set up yet. A developer needs to add the app&apos;s Google key
      (GOOGLE_SERVICE_ACCOUNT_JSON; see docs/google-calendar-setup.md). Until then, each task page has an
      Add to Google Calendar button instead.
    </p>}

    {configured && !delegation && <section>
      <h3>What each person does once</h3>
      <ol>
        <li>Open Google Calendar on a computer, then Settings (the gear icon) → Settings.</li>
        <li>Under <strong>Settings for my calendars</strong>, pick your own calendar (your name).</li>
        <li>In <strong>Share with specific people or groups</strong>, select Add people and groups and add <code>{serviceEmail}</code>.</li>
        <li>Choose <strong>Make changes to events</strong>, then Send. You can ignore the warning that the address is outside your organization.</li>
      </ol>
      <p className="muted small">The app only adds, changes and removes the NMU task events it created. It does not read or change anything else in the calendar.</p>
    </section>}

    {configured && delegation && <p className="notice">
      NMU&apos;s Google Workspace lets the app write to everyone&apos;s calendar directly, so nobody needs to share anything.
    </p>}

    <h3>People</h3>
    <table>
      <thead><tr><th>Person</th><th>Access</th><th>Google Calendar (email)</th><th className="num">Tasks with a due date</th></tr></thead>
      <tbody>
        {people.map((p) => <tr key={p.id}>
          <td>{p.name}</td>
          <td>{p.userType}</td>
          <td>{isEmail(p.email) ? p.email : <span className="text-overdue">No email. Add one in Admin → Users.</span>}</td>
          <td className="num">{p.taskCount}</td>
        </tr>)}
      </tbody>
    </table>

    <SyncForm disabled={!configured} />
  </main>;
}
