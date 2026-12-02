import assert from "node:assert/strict";
import { test } from "node:test";
import { validateExtraTask, type ExtraTaskDraft } from "./project-tasks.ts";

const draft: ExtraTaskDraft = { name: "  Confirm supplies  ", dueDate: "11/06/2026", category: " Shipping ", note: "Ask the partner", ownerIds: ["rec00000000000001"], roleIds: [] };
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
  assert.throws(() => validateExtraTask({ ...draft, ownerIds: ["someone"] }), /valid people/);
  assert.throws(() => validateExtraTask({ ...draft, ownerIds: [], roleIds: [] }), /at least one job title or person/);
  assert.throws(() => validateExtraTask({ ...draft, roleIds: ["x"] }), /valid job titles/);
  assert.deepEqual(validateExtraTask({ ...draft, ownerIds: [], roleIds: ["rec00000000000009", "rec00000000000009"] }).roleIds, ["rec00000000000009"]);
  assert.throws(() => validateExtraTask({ ...draft, note: "x".repeat(10001) }), /10000/);
});

import { dropExistingNames, validateExtraTasks } from "./project-tasks.ts";

const one = { ownerIds: ["rec00000000000001"], roleIds: [] };
test("several steps share one assignment and each is checked like a single task", () => {
  const list = validateExtraTasks([{ name: " A ", dueDate: "11/06/2026", category: "" }, { name: "B", dueDate: "", category: "Shipping" }], one);
  assert.deepEqual(list.map((t) => [t.name, t.dueDate, t.ownerIds]), [["A", "2026-11-06", ["rec00000000000001"]], ["B", "", ["rec00000000000001"]]]);
  assert.throws(() => validateExtraTasks([], one), /at least one/);
  assert.throws(() => validateExtraTasks([{ name: "A", dueDate: "02/30/2026", category: "" }], one), /real due date/);
  assert.throws(() => validateExtraTasks([{ name: "A", dueDate: "", category: "" }], { ownerIds: [], roleIds: [] }), /at least one job title or person/);
});

test("several steps can keep each step's own job titles", () => {
  const list = validateExtraTasks([
    { name: "A", dueDate: "", category: "", roleIds: ["rec00000000000002", "rec00000000000003"] },
    { name: "B", dueDate: "", category: "" }, // a step without job titles stays unassigned, as on Create a project
  ], "step");
  assert.deepEqual(list.map((t) => [t.name, t.ownerIds, t.roleIds]), [["A", [], ["rec00000000000002", "rec00000000000003"]], ["B", [], []]]);
  assert.throws(() => validateExtraTasks([{ name: "A", dueDate: "", category: "", roleIds: ["bad"] }], "step"), /valid job titles/);
  assert.throws(() => validateExtraTasks([{ name: " ", dueDate: "", category: "", roleIds: [] }], "step"), /Task name/);
});

test("steps whose name is already a task in the project are skipped", () => {
  const drafts = validateExtraTasks([{ name: "Book venue", dueDate: "", category: "" }, { name: "Send email", dueDate: "", category: "" }], one);
  const { toAdd, skipped } = dropExistingNames(drafts, ["book VENUE"]);
  assert.deepEqual(toAdd.map((t) => t.name), ["Send email"]);
  assert.equal(skipped, 1);
});
