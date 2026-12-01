"use client";
import { useActionState, useState } from "react";
import { daysBetween, isIsoDate } from "@/lib/dates";
import { describeShift } from "@/lib/day-one";
import { plural } from "@/lib/plural";
import type { SiteLite } from "@/lib/site-location";
import LocationFields from "../../_components/location-fields";
import { saveProjectDetails } from "./actions";
import { usePanelClose } from "./action-panels";
import { addDays } from "@/lib/dates";
import { launchCheck, type OtherTask } from "@/lib/launch-check";
import { LaunchCheckResult } from "../../_components/launch-check";

/**
 * Admin only. The project's location and Day 1 as one editable form, saved
 * together (Nov 17, Cecilia Ye; replaces the separate "Edit location" and
 * "Change Day 1" folds). See saveProjectDetails in ./actions.ts.
 */
// Nov 30 (Cecilia Ye): Day 1, the field changed most often, comes first; the location
// follows; Cancel closes the form without saving (usePanelClose from ActionPanels).
export default function ProjectDetailsForm({ projectId, program, state, city, currentDayOne, sites, openTasks, completedTasks, openDates, others, today }: {
  projectId: string; program: string; state: string; city: string; currentDayOne: string; sites: SiteLite[]; openTasks: number; completedTasks: number;
  openDates: string[]; others: OtherTask[]; today: string; // for the launch check (lib/launch-check.ts)
}) {
  const onCancel = usePanelClose();
  const [result, action, pending] = useActionState(saveProjectDetails, {});
  const [newDayOne, setNewDayOne] = useState(currentDayOne);
  const [resetKey, setResetKey] = useState(0);
  const cancel = () => { setNewDayOne(currentDayOne); setResetKey(k => k + 1); onCancel?.(); };
  const shift = isIsoDate(currentDayOne) && isIsoDate(newDayOne) ? daysBetween(currentDayOne, newDayOne) : 0;
  return <form action={action} className="template-editor project-details">
    <h3>Project details</h3>
    {result.error && <p className="error" role="alert">{result.error}</p>}
    <input type="hidden" name="projectId" value={projectId} />
    <input type="hidden" name="currentDayOne" value={currentDayOne} />
    <fieldset className="template-controls" disabled={pending}>
      <p><label>Day 1<input type="date" name="newDayOne" required value={newDayOne} onChange={event => setNewDayOne(event.target.value)} /></label></p>
      {shift !== 0
        ? <p className="notice" role="status">{plural(openTasks, "open task")} will move {describeShift(shift)}. {plural(completedTasks, "completed task")} will keep {completedTasks === 1 ? "its date" : "their dates"}.</p>
        : <p className="small muted">Changing Day 1 moves every open task&apos;s due date by the same number of days. Completed tasks keep their dates.</p>}
      {shift !== 0 && <LaunchCheckResult
        check={launchCheck(openDates.map(d => addDays(d, shift)), others, today)}
        before={launchCheck(openDates, others, today)}
        dayOne={newDayOne} />}
      <h4 className="form-subhead">Location</h4>
      <LocationFields key={resetKey} sites={sites} defaults={{ city, state, venue: program }} askConfirm={Boolean(result.error?.startsWith("Did you mean"))} editing />
      <p className="small muted">Changing the location does not change any task.</p>
      <p className="form-actions">
        <button className="button-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
        {onCancel && <button className="button-secondary" type="button" onClick={cancel} disabled={pending}>Cancel</button>}
      </p>
    </fieldset>
  </form>;
}
