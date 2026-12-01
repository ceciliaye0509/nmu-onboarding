import assert from "node:assert/strict";
import { test } from "node:test";
import { validateTaskEdit } from "./task-editing.ts";

const draft = { name: "Confirm supplies", category: "Materials", dueDate: "11/06/2026", replaceAssignments: false, ownerIds: ["rec00000000000001"] };
test("task edits keep assignments unless replacement is explicitly selected", () => {
  const result = validateTaskEdit(draft);
  assert.deepEqual(result.ownerIds, []);
  assert.equal(result.dueDate, "2026-11-06");
  assert.equal(validateTaskEdit({ ...draft, dueDate: "" }).dueDate, "");
});
test("replacement needs valid owners and invalid dates cannot silently save", () => {
  assert.throws(() => validateTaskEdit({ ...draft, replaceAssignments: true, ownerIds: [] }), /at least one/);
  assert.deepEqual(validateTaskEdit({ ...draft, replaceAssignments: true, ownerIds: [], roleIds: ["recAbI7BjlfoJV4bG", "recAbI7BjlfoJV4bG"] }).roleIds, ["recAbI7BjlfoJV4bG"]);
  assert.throws(() => validateTaskEdit({ ...draft, replaceAssignments: true, ownerIds: [], roleIds: ["nope"] }), /valid job titles/);
  assert.deepEqual(validateTaskEdit({ ...draft, roleIds: ["recAbI7BjlfoJV4bG"] }).roleIds, []);
  assert.throws(() => validateTaskEdit({ ...draft, replaceAssignments: true, ownerIds: ["someone"] }), /valid owner/);
  assert.throws(() => validateTaskEdit({ ...draft, dueDate: "02/30/2026" }), /real due date/);
  assert.deepEqual(validateTaskEdit({ ...draft, replaceAssignments: true, ownerIds: [...draft.ownerIds, ...draft.ownerIds] }).ownerIds, draft.ownerIds);
});
