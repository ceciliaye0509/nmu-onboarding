"use client";

import { useEffect, useRef, useState } from "react";
import { dueDateFrom, formatDate, isIsoDate } from "@/lib/dates";
import { launchCheck, weekRange, type LaunchCheck, type OtherTask } from "@/lib/launch-check";
import { BUSY_WEEK_OPEN_TASKS } from "@/lib/month-calendar";
import { plural } from "@/lib/plural";

// Launch check (Nov 30, Cecilia Ye): see lib/launch-check.ts. Shown under Day 1 on
// Create a project and Edit project details, before anything is saved.

function othersText(week: LaunchCheck["weeks"][number]): string {
  return week.others.map((o) => `${o.label} ${o.count}`).join(", ");
}

function weekLine(w: LaunchCheck["weeks"][number]) {
  return <>
    <strong>{weekRange(w.start)}</strong> · {plural(w.total, "open task")}: this project {w.mine}
    {w.others.length > 0 ? `, ${othersText(w)}` : ""}
  </>;
}

export function LaunchCheckResult({ check, dayOne, before }: { check: LaunchCheck; dayOne: string; before?: LaunchCheck }) {
  if (check.weeks.length === 0 && check.alreadyOverdue === 0) return null;
  const { heaviest, busiest } = check;
  return (
    <section className="launch-check" aria-live="polite">
      <h4 className="form-subhead">Launch check</h4>
      {busiest && (
        <p className="small">
          With Day 1 on {formatDate(dayOne)}, the heaviest week has <strong>{plural(busiest.total, "open task")}</strong> across all projects
          {before?.busiest && before.busiest.total !== busiest.total
            ? <> ({before.busiest.total > busiest.total ? "down" : "up"} from {before.busiest.total} with the current Day 1)</>
            : before?.busiest ? <> (the same as with the current Day 1)</> : null}.
        </p>
      )}
      {heaviest.length > 0 && (
        <ul className="launch-weeks">
          {heaviest.map((w) => <li key={w.start} className={w.busy ? "launch-busy" : undefined}>{weekLine(w)}</li>)}
        </ul>
      )}
      {check.alreadyOverdue > 0 && (
        <p className="small launch-overdue">
          {plural(check.alreadyOverdue, "task")} would already be overdue: {check.alreadyOverdue === 1 ? "its" : "their"} due date would be before today.
        </p>
      )}
      {check.weeks.length > 0 && (
        <details className="launch-table">
          <summary>Week by week</summary>
          <p className="small muted">Weeks with {BUSY_WEEK_OPEN_TASKS} or more open tasks are marked busy, as on the calendar.</p>
          <table>
            <thead><tr><th>Week</th><th>This project</th><th>Other projects</th><th>Total</th></tr></thead>
            <tbody>
              {check.weeks.map((w) => (
                <tr key={w.start} className={w.busy ? "launch-row-busy" : undefined}>
                  <td>{weekRange(w.start)}</td>
                  <td>{w.mine}</td>
                  <td>{w.others.length ? othersText(w) : "—"}</td>
                  <td>{w.total}{w.busy ? " · busy" : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}

type TemplateDays = { id: string; steps: { id: string; days: number | null }[] };

/**
 * Create a project: reads the template, the chosen steps and Day 1 from the form it
 * sits in, so the existing fields need no changes, and updates as they change.
 */
export function LiveLaunchCheck({ templates, others, today }: { templates: TemplateDays[]; others: OtherTask[]; today: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ dayOne: string; dates: string[] }>({ dayOne: "", dates: [] });
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const read = () => {
      const data = new FormData(form);
      const dayOne = String(data.get("startDate") || "");
      const template = templates.find((t) => t.id === data.get("templateId"));
      if (!template || !isIsoDate(dayOne)) return setState({ dayOne: "", dates: [] });
      const picked = data.get("customSteps") ? new Set(data.getAll("stepIds").map(String)) : null;
      const dates = template.steps
        .filter((s) => s.days !== null && (!picked || picked.has(s.id)))
        .map((s) => dueDateFrom(dayOne, s.days!));
      setState({ dayOne, dates });
    };
    read();
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    return () => { form.removeEventListener("input", read); form.removeEventListener("change", read); };
  }, [templates]);
  return (
    <div ref={ref}>
      {state.dayOne && <LaunchCheckResult check={launchCheck(state.dates, others, today)} dayOne={state.dayOne} />}
    </div>
  );
}
