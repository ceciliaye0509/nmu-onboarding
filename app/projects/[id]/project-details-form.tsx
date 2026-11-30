"use client";
import { useActionState, useState } from "react";
import { daysBetween, isIsoDate } from "@/lib/dates";
import { describeShift } from "@/lib/day-one";
import { plural } from "@/lib/plural";
import type { SiteLite } from "@/lib/site-location";
import LocationFields from "../../_components/location-fields";
import { saveProjectDetails } from "./actions";

/**
 * Admin only. The project's location and Day 1 as one editable form, saved
 * together (Nov 17, Cecilia Ye; replaces the separate "Edit location" and
 * "Change Day 1" folds). See saveProjectDetails in ./actions.ts.
 */
export default function ProjectDetailsForm({ projectId, program, state, city, currentDayOne, sites, openTasks, completedTasks }: {
  projectId: string; program: string; state: string; city: string; currentDayOne: string; sites: SiteLite[]; openTasks: number; completedTasks: number;
}) {
  const [result, action, pending] = useActionState(saveProjectDetails, {});
  const [newDayOne, setNewDayOne] = useState(currentDayOne);
  const shift = isIsoDate(currentDayOne) && isIsoDate(newDayOne) ? daysBetween(currentDayOne, newDayOne) : 0;
  return <form action={action} className="template-editor project-details">
    <h3>Project details</h3>
    {result.error && <p className="error" role="alert">{result.error}</p>}
    <input type="hidden" name="projectId" value={projectId} />
    <input type="hidden" name="currentDayOne" value={currentDayOne} />
    <fieldset className="template-controls" disabled={pending}>
      <LocationFields sites={sites} defaults={{ city, state, venue: program }} askConfirm={Boolean(result.error?.startsWith("Did you mean"))} />
      <p><label>Day 1<input type="date" name="newDayOne" required value={newDayOne} onChange={event => setNewDayOne(event.target.value)} /></label></p>
      {shift !== 0
        ? <p className="notice" role="status">{plural(openTasks, "open task")} will move {describeShift(shift)}. {plural(completedTasks, "completed task")} will keep {completedTasks === 1 ? "its date" : "their dates"}.</p>
        : <p className="small muted">Changing Day 1 moves every open task&apos;s due date by the same number of days. Completed tasks keep their dates. Changing the location does not change any task.</p>}
      <button className="button-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
    </fieldset>
  </form>;
}
