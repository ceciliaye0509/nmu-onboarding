// Moving a project's Day 1 (CLAUDE.md > Timeline rules):
// every OPEN task's due date moves with it; completed tasks keep their dates.
//
// This file only calculates. The server action in app/projects/[id]/actions.ts
// reads the records, checks permissions and writes the plan to Airtable.

import { addDays, daysBetween, isIsoDate } from "./dates.ts";

export type DayOneTask = {
  id: string;
  dueDate: string; // the task's current due date (chooseDueDate with the OLD Day 1), "" if none
  savedDate: string; // Work → Due Date (Saved) as stored, "" if empty
  completed: boolean; // Work → Completed Date is set
};

export type DayOneChange = {
  id: string;
  from: string; // Due Date (Saved) before the move, "" if it was empty (used to undo)
  to: string; // new Due Date (Saved)
};

export type DayOnePlan = { shiftDays: number; moved: number; kept: number; changes: DayOneChange[] };

export function planDayOneMove(oldDayOne: string, newDayOne: string, tasks: DayOneTask[]): DayOnePlan {
  if (!isIsoDate(oldDayOne)) throw new Error("This project has no Day 1 yet, so there is nothing to move.");
  if (!isIsoDate(newDayOne)) throw new Error("Enter the new Day 1 as a date.");
  const shiftDays = daysBetween(oldDayOne, newDayOne);
  if (shiftDays === 0) throw new Error("The new Day 1 is the same as the current one. Nothing was changed.");

  const changes: DayOneChange[] = [];
  let moved = 0;
  let kept = 0;
  for (const task of tasks) {
    if (!isIsoDate(task.dueDate)) continue; // no due date: nothing to move
    if (task.completed) {
      kept += 1;
      // A completed task whose date comes from Day 1 − Days would move by itself
      // when Day 1 changes. Save its current date so it keeps it.
      if (!isIsoDate(task.savedDate.slice(0, 10))) changes.push({ id: task.id, from: task.savedDate, to: task.dueDate });
      continue;
    }
    // ASSUMPTION: an open task moves by the same number of days as Day 1, starting
    // from its CURRENT due date. A date an Admin adjusted by hand keeps its
    // adjustment (for example 3 days earlier than the template) instead of going
    // back to Day 1 − Days. Not decided yet; see docs/open-questions.md.
    moved += 1;
    changes.push({ id: task.id, from: task.savedDate, to: addDays(task.dueDate, shiftDays) });
  }
  return { shiftDays, moved, kept, changes };
}

/** "14 days later" / "1 day earlier", for messages. */
export function describeShift(shiftDays: number): string {
  const n = Math.abs(shiftDays);
  return `${n} day${n === 1 ? "" : "s"} ${shiftDays > 0 ? "later" : "earlier"}`;
}
