"use client";

import { useEffect, useRef, useState } from "react";
import { dueDateFrom, isIsoDate } from "@/lib/dates";
import { launchCheck, weekRange, type LaunchCheck, type OtherTask } from "@/lib/launch-check";
import { plural } from "@/lib/plural";

// Launch check (Nov 30, Cecilia Ye): see lib/launch-check.ts. Shown under Day 1 on
// Create a project and Edit project details, before anything is saved.

// Dec 3 (Cecilia Ye, TA feedback): the check is one number and one line. The list of
// the three heaviest weeks and the Week by week table were too much to read.

/** "Seattle University", "Seattle University and 2 other projects", or "" when none. */
function overlapText(week: LaunchCheck["weeks"][number]): string {
  if (week.others.length === 0) return "";
  const [first, ...rest] = week.others; // most tasks first
  return rest.length === 0 ? first.label : `${first.label} and ${plural(rest.length, "other project")}`;
}

/** "14 more than now", "3 fewer than now" or "same as now". */
function changeText(now: number, then: number): string {
  if (then === now) return "same as now";
  return then > now ? `${then - now} more than now` : `${now - then} fewer than now`;
}

export function LaunchCheckResult({ check, before }: { check: LaunchCheck; dayOne: string; before?: LaunchCheck }) {
  const { busiest } = check;
  if (!busiest && check.alreadyOverdue === 0) return null;
  const overlap = busiest ? overlapText(busiest) : "";
  return (
    <section className="launch-check" aria-live="polite">
      <h4 className="form-subhead">Launch check</h4>
      {busiest && (
        <>
          <p className="launch-headline">
            Busiest week: <strong>{plural(busiest.total, "task")}</strong>
            {before?.busiest && <span className="launch-change"> · {changeText(before.busiest.total, busiest.total)}</span>}
          </p>
          <p className="small muted">
            {weekRange(busiest.start)}{overlap ? `, overlaps with ${overlap}` : ", this project only"}
          </p>
        </>
      )}
      {check.alreadyOverdue > 0 && (
        <p className="small launch-overdue">{plural(check.alreadyOverdue, "task")} would already be overdue.</p>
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
