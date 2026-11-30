// Tests for Admin role management rules. Made-up records only.

import assert from "node:assert/strict";
import { test } from "node:test";

import { checkRoleCanBeDeleted, roleUsage, validateRoleName } from "./role-admin.ts";

const roles = [
  { id: "rPM", name: "Program Manager" },
  { id: "rGW", name: "Grant Writer" },
];

test("role names are trimmed, single-spaced and required", () => {
  assert.equal(validateRoleName("  Volunteer   Coordinator ", roles), "Volunteer Coordinator");
  assert.throws(() => validateRoleName("   ", roles), /Enter a role name/);
});

test("role names must be unique, ignoring capitals; a role may keep its own name", () => {
  assert.throws(() => validateRoleName("program manager", roles), /already a role/);
  assert.equal(validateRoleName("Program Manager", roles, "rPM"), "Program Manager");
  assert.equal(validateRoleName("Program Lead", roles, "rPM"), "Program Lead");
});

test("usage counts people, template steps and tasks that link to the role", () => {
  const usage = roleUsage("rGW", {
    userRoleIds: [["rGW"], ["rPM"], []],
    stepRoleIds: [["rPM", "rGW"], ["rGW"]],
    taskRoleIds: [["rPM"]],
  });
  assert.deepEqual(usage, { users: 1, steps: 2, tasks: 0 });
});

test("a role can be deleted only when nothing uses it", () => {
  assert.doesNotThrow(() => checkRoleCanBeDeleted("Unused", { users: 0, steps: 0, tasks: 0 }));
  assert.throws(() => checkRoleCanBeDeleted("Grant Writer", { users: 1, steps: 2, tasks: 0 }), /1 user, 2 template steps still use it/);
  assert.throws(() => checkRoleCanBeDeleted("Program Manager", { users: 0, steps: 0, tasks: 3 }), /3 tasks still use it/);
  assert.throws(() => checkRoleCanBeDeleted("Board Member", { users: 1, steps: 0, tasks: 0 }), /because 1 user still uses it/);
});
