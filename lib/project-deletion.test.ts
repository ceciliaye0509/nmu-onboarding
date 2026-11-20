import assert from "node:assert/strict";
import { test } from "node:test";
import { confirmationMatches, sharedTaskCount, summarizeProjectTasks } from "./project-deletion.ts";

test("deletion summary counts tasks, completed tasks and tasks with notes", () => {
  const tasks = [
    { notes: "", completedDate: "" },
    { notes: "call host", completedDate: "" },
    { notes: "  ", completedDate: "2026-11-02" },
    { notes: "done early", completedDate: "2026-11-03" },
  ];
  assert.deepEqual(summarizeProjectTasks(tasks), { total: 4, completed: 2, withNotes: 2 });
  assert.deepEqual(summarizeProjectTasks([]), { total: 0, completed: 0, withNotes: 0 });
});

test("the confirmation is the word delete, ignoring case and extra spaces", () => {
  assert.equal(confirmationMatches("delete"), true);
  assert.equal(confirmationMatches("  DELETE "), true);
  assert.equal(confirmationMatches("del"), false);
  assert.equal(confirmationMatches("09/17/2026 - Seattle WA - Seattle University"), false);
  assert.equal(confirmationMatches(""), false);
});

test("a task linked to another project blocks deletion", () => {
  assert.equal(sharedTaskCount("A", [["A"], ["A"], ["B"]]), 0);
  assert.equal(sharedTaskCount("A", [["A"], ["A", "B"]]), 1);
});
