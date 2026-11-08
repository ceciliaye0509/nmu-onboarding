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

test("the confirmation must match the project name, ignoring case and extra spaces", () => {
  const name = "09/17/2026 - Seattle WA - Seattle University";
  assert.equal(confirmationMatches(name, name), true);
  assert.equal(confirmationMatches(name, "  09/17/2026 - seattle wa -  SEATTLE UNIVERSITY "), true);
  assert.equal(confirmationMatches(name, "09/17/2026 - Seattle WA"), false);
  assert.equal(confirmationMatches(name, ""), false);
  assert.equal(confirmationMatches("", ""), false);
});

test("a task linked to another project blocks deletion", () => {
  assert.equal(sharedTaskCount("A", [["A"], ["A"], ["B"]]), 0);
  assert.equal(sharedTaskCount("A", [["A"], ["A", "B"]]), 1);
});
