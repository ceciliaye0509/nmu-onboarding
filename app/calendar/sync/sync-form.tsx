"use client";

import { useActionState } from "react";
import { plural } from "@/lib/plural";

import { syncCalendarsNow } from "./actions";

export default function SyncForm({ disabled }: { disabled: boolean }) {
  const [state, action, pending] = useActionState(syncCalendarsNow, {});
  const report = state.report;
  return <form action={action}>
    <p>
      <button type="submit" className="button-primary" disabled={disabled || pending}>
        {pending ? "Syncing…" : "Sync calendars now"}
      </button>{" "}
      <span className="muted small">The app also syncs by itself after every change. Use this after changing tasks straight in Airtable, or to check that everything worked.</span>
    </p>
    {state.error && <p className="error" role="alert">{state.error}</p>}
    {report?.error && <p className="error" role="alert">{report.error}</p>}
    {report && !report.error && <>
      <p className="notice" role="status">
        Sync finished. {report.results.filter((r) => !r.error).length} of {plural(report.results.length, "calendar")} {report.results.length === 1 ? "is" : "are"} up to date.
      </p>
      <table>
        <thead><tr><th>Calendar</th><th>People</th><th className="num">Added</th><th className="num">Updated</th><th className="num">Removed</th><th className="num">Already right</th><th>Problem</th></tr></thead>
        <tbody>
          {report.results.map((r) => <tr key={r.calendarId}>
            <td>{r.calendarId}</td>
            <td>{r.people.join(", ")}</td>
            <td className="num">{r.created}</td>
            <td className="num">{r.updated}</td>
            <td className="num">{r.removed}</td>
            <td className="num">{r.unchanged}</td>
            <td className={r.error ? "text-overdue" : "muted"}>{r.error || "—"}</td>
          </tr>)}
        </tbody>
      </table>
      {report.missingEmail.length > 0 && <p className="muted small">No email yet, so no calendar: {report.missingEmail.join(", ")}. Add an email in Admin → Users.</p>}
    </>}
  </form>;
}
