import assert from "node:assert/strict";
import { test } from "node:test";
import { teamChanges, teamRevision } from "./team-management.ts";

test("team updates preserve other managers and do not mutate loaded records", () => {
  const staff = [{ id: "a", managedByIds: ["leaderA", "leaderB"] }, { id: "b", managedByIds: ["leaderB"] }];
  const before = structuredClone(staff);
  assert.deepEqual(teamChanges(staff, "leaderA", ["b"]), [{ id: "a", managedByIds: ["leaderB"] }, { id: "b", managedByIds: ["leaderB", "leaderA"] }]);
  assert.deepEqual(staff, before);
});
test("an explicitly empty team removes every membership and stays empty", () => {
  const changes = teamChanges([{ id: "a", managedByIds: ["leaderA"] }], "leaderA", []);
  assert.deepEqual(changes, [{ id: "a", managedByIds: [] }]);
  assert.equal(teamRevision(changes, "leaderA"), "[]");
  assert.deepEqual(teamChanges(changes, "leaderA", []), []);
});
test("stale or forged non-Staff ids cannot be inserted into a team", () => {
  assert.throws(() => teamChanges([{ id: "staff", managedByIds: [] }], "leader", ["admin"]), /staff list changed/);
});
test("team revisions ignore other leaders' membership changes and record order", () => {
  assert.equal(teamRevision([{ id: "b", managedByIds: ["one"] }, { id: "a", managedByIds: ["two", "one"] }], "one"), teamRevision([{ id: "a", managedByIds: ["one"] }, { id: "b", managedByIds: ["one", "two"] }], "one"));
});

import { managersAfterEdit, managersRevision } from "./team-management.ts";

test("editing a staff member's leaders keeps other managers and replaces only leaders", () => {
  assert.deepEqual(managersAfterEdit(["L1", "X9"], ["L1", "L2", "L3"], ["L2", "L3"]), ["X9", "L2", "L3"]);
  assert.deepEqual(managersAfterEdit([], ["L1"], []), []);
  assert.throws(() => managersAfterEdit([], ["L1"], ["L7"]), /changed/);
});

test("managers revision does not depend on order", () => {
  assert.equal(managersRevision(["b", "a"]), managersRevision(["a", "b"]));
});

import { matrixChanges, matrixRevision } from "./team-management.ts";

test("the grid only returns staff whose leaders changed and keeps other managers", () => {
  const staff = [{ id: "s1", managedByIds: ["L1", "X9"] }, { id: "s2", managedByIds: [] }, { id: "s3", managedByIds: ["L2"] }];
  const changes = matrixChanges(staff, ["L1", "L2"], ["s1|L1", "s2|L2", "s3|L2"]);
  assert.deepEqual(changes, [{ id: "s2", managedByIds: ["L2"] }]);
  const removal = matrixChanges(staff, ["L1", "L2"], ["s3|L2"]);
  assert.deepEqual(removal.map(c => c.id), ["s1"]);
  assert.deepEqual(removal[0].managedByIds, ["X9"]);
  assert.throws(() => matrixChanges(staff, ["L1"], ["s1|L7"]), /changed/);
});

test("grid revision changes when any staff member's managers change", () => {
  assert.notEqual(matrixRevision([{ id: "a", managedByIds: [] }]), matrixRevision([{ id: "a", managedByIds: ["L1"] }]));
});
