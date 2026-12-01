import assert from "node:assert/strict";
import { test } from "node:test";

import { notesFromOtherLaunches, parseNotes, personalNotes } from "./past-notes.ts";

test("parseNotes reads dated entries and keeps free text", () => {
  assert.deepEqual(parseNotes("2026-10-01 · Jane Smith: Call Joe, not the front desk.\n\nOld note without a date"), [
    { date: "2026-10-01", author: "Jane Smith", text: "Call Joe, not the front desk." },
    { date: "", author: "", text: "Old note without a date" },
  ]);
  assert.deepEqual(parseNotes(""), []);
});

test("personalNotes drops automatic lines and repeats", () => {
  const notes = [
    "2026-11-01 · Ann Lee: Task created.\nBring the signed waiver.",
    "2026-11-02 · Ann Lee: Marked task as done.",
    "2026-11-02 · Ann Lee: Reopened task.",
    "2026-11-03 · Ann Lee: Uploaded attachment: map.pdf (12 KB)",
    "2026-11-03 · Ann Lee: Removed attachment: map.pdf",
    "2026-11-04 · Willy Bowker: Updated task details and replaced its assignments.",
    "2026-11-05 · Ann Lee: Pool needs 3 weeks' notice.",
    "2026-11-05 · Ann Lee: Pool needs 3 weeks' notice.",
    "2026-11-06 · Ann Lee: Task created.",
  ].join("\n\n");
  assert.deepEqual(personalNotes(notes).map((n) => n.text), ["Bring the signed waiver.", "Pool needs 3 weeks' notice."]);
});

test("notesFromOtherLaunches finds the same step in other projects, newest first", () => {
  const me = { id: "t1", stepId: "s1", projectId: "p1", notes: "2026-11-20 · Me: mine" };
  const tasks = [
    me,
    { id: "t2", stepId: "s1", projectId: "p2", notes: "2026-09-01 · Ann: older" },
    { id: "t3", stepId: "s1", projectId: "p3", notes: "2026-10-01 · Bo: first\n\n2026-10-05 · Bo: newer" },
    { id: "t4", stepId: "s1", projectId: "p4", notes: "2026-10-09 · Bo: Marked task as done." },
    { id: "t5", stepId: "s2", projectId: "p5", notes: "2026-10-09 · Cy: other step" },
    { id: "t6", stepId: "s1", projectId: "p1", notes: "2026-10-09 · Cy: same project" },
  ];
  const result = notesFromOtherLaunches(me, tasks);
  assert.deepEqual(result.map((r) => r.task.id), ["t3", "t2"]);
  assert.deepEqual(result[0].notes.map((n) => n.text), ["newer", "first"]);
  assert.deepEqual(notesFromOtherLaunches({ ...me, stepId: "" }, tasks), []);
  assert.equal(notesFromOtherLaunches(me, tasks, 1).length, 1);
});
