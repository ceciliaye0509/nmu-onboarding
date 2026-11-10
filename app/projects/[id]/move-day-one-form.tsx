"use client";
import { useActionState, useState } from "react";
import { daysBetween, formatDate, isIsoDate } from "@/lib/dates";
import { describeShift } from "@/lib/day-one";
import { moveDayOne } from "./actions";

/** Admin only, local development only. See moveDayOne in ./actions.ts. */
export default function MoveDayOneForm({ projectId, currentDayOne, openTasks, completedTasks }: {
  projectId: string; currentDayOne: string; openTasks: number; completedTasks: number;
}) {
  const [result, action, pending] = useActionState(moveDayOne, {});
  const [newDayOne, setNewDayOne] = useState(currentDayOne);
  const shift = isIsoDate(currentDayOne) && isIsoDate(newDayOne) ? daysBetween(currentDayOne, newDayOne) : 0;
  return <details className="overdue-details">
    <summary>Change Day 1</summary>
    <form action={action}>
      <p className="small muted">Current Day 1: {formatDate(currentDayOne)}. When Day 1 moves, every open task&apos;s due date moves by the same number of days. Completed tasks keep their dates.</p>
      {result.error && <p className="error" role="alert">{result.error}</p>}
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="currentDayOne" value={currentDayOne} />
      <p><label>New Day 1 <input type="date" name="newDayOne" required value={newDayOne} onChange={event => setNewDayOne(event.target.value)} /></label></p>
      {shift !== 0 && <p className="notice" role="status">{openTasks} open task(s) will move {describeShift(shift)}. {completedTasks} completed task(s) will keep their dates.</p>}
      <button className="button-primary" type="submit" disabled={pending || shift === 0}>{pending ? "Moving tasks…" : "Change Day 1"}</button>
    </form>
  </details>;
}
