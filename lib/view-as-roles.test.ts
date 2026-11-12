// Tests for the temporary role-based "Viewing as" menu. Made-up records only.

import assert from "node:assert/strict";
import { test } from "node:test";

import { roleViewOptions, type RoleRecord, type RoleUser } from "./view-as-roles.ts";

const roles: RoleRecord[] = [
  { id: "rGW", name: "Grant Writer" },
  { id: "rPM", name: "Program Manager" },
  { id: "rBM", name: "Board Member" },
  { id: "rXX", name: "Volunteer Lead" },
];

function u(id: string, name: string, roleIds: string[], fields: Partial<RoleUser> = {}): RoleUser {
  return { id, name, userType: "Staff", roleIds, active: true, ...fields };
}

test("roles are listed in the agreed order, unknown roles last", () => {
  const names = roleViewOptions(roles, []).map((o) => o.roleName);
  assert.deepEqual(names, ["Program Manager", "Grant Writer", "Board Member", "Volunteer Lead"]);
});

test("the named stand-in is used when several active users hold a role", () => {
  const users = [
    u("u1", "Alex Avery", ["rPM"], { userType: "Admin" }),
    u("u2", "Willy Bowker", ["rPM"], { userType: "Admin" }),
  ];
  const pm = roleViewOptions(roles, users).find((o) => o.roleName === "Program Manager")!;
  assert.equal(pm.userId, "u2");
  assert.equal(pm.userType, "Admin");
});

test("without a named stand-in, the first active user by name is used", () => {
  const users = [u("u3", "Zoe Board", ["rBM"]), u("u4", "Ann Board", ["rBM"])];
  const bm = roleViewOptions(roles, users).find((o) => o.roleName === "Board Member")!;
  assert.equal(bm.userId, "u4");
});

test("inactive users are never used, and a role with nobody active has no user", () => {
  const users = [u("u5", "Jane Smith", ["rGW"], { active: false })];
  const gw = roleViewOptions(roles, users).find((o) => o.roleName === "Grant Writer")!;
  assert.equal(gw.userId, "");
  assert.equal(gw.userName, "");
});
