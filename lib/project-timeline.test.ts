import assert from "node:assert/strict";
import { test } from "node:test";

import { projectTimeline } from "./project-timeline.ts";

test("projectTimeline puts tasks into weeks up to Day 1", () => {
  const timeline = projectTimeline([
    { dueDate: "2026-11-02", status: "done" },
    { dueDate: "2026-11-04", status: "overdue" },
    { dueDate: "2026-11-20", status: "upcoming" },
    { dueDate: "2026-11-21", status: "due-soon" },
    { dueDate: "", status: "no-date" },
  ], "2026-12-01", "2026-11-18")!;
  assert.deepEqual(timeline.weeks.map((w) => w.start), ["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29"]);
  assert.deepEqual(timeline.weeks[0], { start: "2026-11-01", done: 1, overdue: 1, open: 0 });
  assert.deepEqual(timeline.weeks[2], { start: "2026-11-15", done: 0, overdue: 0, open: 2 });
  assert.equal(timeline.most, 2);
  assert.equal(timeline.todayIndex, 2);
  assert.equal(timeline.dayOneIndex, 4);
});

test("projectTimeline marks today outside the timeline and handles no dates", () => {
  const timeline = projectTimeline([{ dueDate: "2027-03-01", status: "upcoming" }], "2027-03-01", "2026-11-30")!;
  assert.equal(timeline.weeks.length, 1);
  assert.equal(timeline.todayIndex, -1);
  assert.equal(timeline.dayOneIndex, 0);
  assert.equal(projectTimeline([{ dueDate: "", status: "no-date" }], "2027-03-01", "2026-11-30"), null);
});
