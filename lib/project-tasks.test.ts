import assert from "node:assert/strict";
import { test } from "node:test";
import { validateExtraTask, type ExtraTaskDraft } from "./project-tasks.ts";

const draft: ExtraTaskDraft = { name: "  Confirm supplies  ", dueDate: "11/06/2026", category: " Shipping ", note: "Ask the partner", ownerId: "rec00000000000001" };
test("extra tasks accept an explicit owner, custom type and English date", () => {
  assert.deepEqual(validateExtraTask({ ...draft, category: "Partnerships" }), { ...draft, name: "Confirm supplies", category: "Partnerships", dueDate: "2026-11-06" });
  assert.equal(validateExtraTask({ ...draft, dueDate: "" }).dueDate, "");
});
test("extra tasks accept the date picker's YYYY-MM-DD as well as MM/DD/YYYY", () => {
  assert.equal(validateExtraTask({ ...draft, dueDate: "2026-11-06" }).dueDate, "2026-11-06");
  assert.equal(validateExtraTask({ ...draft, dueDate: "11/6/2026" }).dueDate, "2026-11-06");
  assert.throws(() => validateExtraTask({ ...draft, dueDate: "2026-02-30" }), /real due date/);
});
test("invalid extra tasks fail before a write can be made", () => {
  assert.throws(() => validateExtraTask({ ...draft, name: " " }), /Task name/);
  assert.throws(() => validateExtraTask({ ...draft, dueDate: "02/30/2026" }), /real due date/);
  assert.throws(() => validateExtraTask({ ...draft, ownerId: "someone" }), /owner/);
  assert.throws(() => validateExtraTask({ ...draft, note: "x".repeat(10001) }), /10000/);
});

import { dropExistingNames, validateExtraTasks } from "./project-tasks.ts";

test("several steps share one owner and each is checked like a single task", () => {
  const list = validateExtraTasks([{ name: " A ", dueDate: "11/06/2026", category: "" }, { name: "B", dueDate: "", category: "Shipping" }], "rec00000000000001");
  assert.deepEqual(list.map((t) => [t.name, t.dueDate, t.ownerId]), [["A", "2026-11-06", "rec00000000000001"], ["B", "", "rec00000000000001"]]);
  assert.throws(() => validateExtraTasks([], "rec00000000000001"), /at least one/);
  assert.throws(() => validateExtraTasks([{ name: "A", dueDate: "02/30/2026", category: "" }], "rec00000000000001"), /real due date/);
});

test("steps whose name is already a task in the project are skipped", () => {
  const drafts = validateExtraTasks([{ name: "Book venue", dueDate: "", category: "" }, { name: "Send email", dueDate: "", category: "" }], "rec00000000000001");
  const { toAdd, skipped } = dropExistingNames(drafts, ["book VENUE"]);
  assert.deepEqual(toAdd.map((t) => t.name), ["Send email"]);
  assert.equal(skipped, 1);
});
