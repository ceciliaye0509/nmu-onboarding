// Tests for Admin user management rules. Made-up records only.

import assert from "node:assert/strict";
import { test } from "node:test";

import { checkAdminProtection, validateUserInput, type ExistingUser, type UserInput } from "./user-admin.ts";

const users: ExistingUser[] = [
  { id: "a1", email: "admin.one@example.com", userType: "Admin", active: true },
  { id: "a2", email: "admin.two@example.com", userType: "Admin", active: true },
  { id: "s1", email: "staff@example.com", userType: "Staff", active: true },
  { id: "s2", email: "", userType: "Staff", active: true },
];
const roleIds = ["rPM", "rGW"];
const input: UserInput = { firstName: " Pat ", lastName: "Lee", email: " Pat.Lee@Example.com ", userType: "Staff", roleIds: ["rGW", "rGW"], status: "Active" };

test("cleans the values: trims names, lowercases the email, removes duplicate roles", () => {
  const out = validateUserInput(input, { users, roleIds });
  assert.equal(out.firstName, "Pat");
  assert.equal(out.email, "pat.lee@example.com");
  assert.deepEqual(out.roleIds, ["rGW"]);
});

test("email may be empty; when given it must look like an email and not belong to someone else", () => {
  // Dec 5 (Cecilia Ye): someone who never signs in can still be assigned tasks.
  assert.equal(validateUserInput({ ...input, email: " " }, { users, roleIds }).email, "");
  // Two people without an email are not a clash (s2 has none).
  assert.equal(validateUserInput({ ...input, email: "" }, { users, roleIds, editingId: "s1" }).email, "");
  assert.throws(() => validateUserInput({ ...input, email: "not-an-email" }, { users, roleIds }), /valid email/);
  assert.throws(() => validateUserInput({ ...input, email: "STAFF@example.com" }, { users, roleIds }), /Another user/);
  // A user may keep their own email when edited.
  assert.equal(validateUserInput({ ...input, email: "staff@example.com" }, { users, roleIds, editingId: "s1" }).email, "staff@example.com");
});

test("first name, user type, status and roles must be valid", () => {
  assert.throws(() => validateUserInput({ ...input, firstName: "" }, { users, roleIds }), /first name/);
  assert.throws(() => validateUserInput({ ...input, userType: "Owner" }, { users, roleIds }), /user type/);
  assert.throws(() => validateUserInput({ ...input, status: "Gone" }, { users, roleIds }), /Active or Inactive/);
  assert.throws(() => validateUserInput({ ...input, roleIds: ["rXX"] }, { users, roleIds }), /no longer exists/);
});

test("an Admin cannot deactivate themselves or change their own user type", () => {
  assert.throws(() => checkAdminProtection("a1", users, "a1", { userType: "Admin", status: "Inactive" }), /deactivate yourself/);
  assert.throws(() => checkAdminProtection("a1", users, "a1", { userType: "Staff", status: "Active" }), /your own user type/);
  // Editing yourself without those changes is fine.
  assert.doesNotThrow(() => checkAdminProtection("a1", users, "a1", { userType: "Admin", status: "Active" }));
});

test("an Admin can deactivate or demote another Admin while one active Admin remains", () => {
  assert.doesNotThrow(() => checkAdminProtection("a1", users, "a2", { userType: "Admin", status: "Inactive" }));
  assert.doesNotThrow(() => checkAdminProtection("a1", users, "a2", { userType: "Staff", status: "Active" }));
});

test("no change may leave the app without an active Admin", () => {
  const oneAdmin: ExistingUser[] = [
    { id: "a1", email: "a@example.com", userType: "Admin", active: false },
    { id: "a2", email: "b@example.com", userType: "Admin", active: true },
    { id: "s1", email: "c@example.com", userType: "Staff", active: true },
  ];
  // Even if the viewer's own record was deactivated meanwhile, the last active Admin stays.
  assert.throws(() => checkAdminProtection("a1", oneAdmin, "a2", { userType: "Admin", status: "Inactive" }), /without an active Admin/);
  assert.throws(() => checkAdminProtection("a1", oneAdmin, "a2", { userType: "Leadership", status: "Active" }), /without an active Admin/);
  // Promoting someone first makes it possible.
  const twoAdmins = oneAdmin.map((u) => (u.id === "s1" ? { ...u, userType: "Admin" } : u));
  assert.doesNotThrow(() => checkAdminProtection("a1", twoAdmins, "a2", { userType: "Staff", status: "Active" }));
});

test("adding a new user never breaks the protection", () => {
  assert.doesNotThrow(() => checkAdminProtection("a1", users, "", { userType: "Staff", status: "Inactive" }));
});

test("an Admin cannot remove their own email, and the last Admin who can sign in keeps one", () => {
  assert.throws(() => checkAdminProtection("a1", users, "a1", { userType: "Admin", status: "Active", email: "" }), /your own email/);
  const oneAdmin: ExistingUser[] = [
    { id: "a1", email: "a@example.com", userType: "Admin", active: true },
    { id: "a2", email: "", userType: "Admin", active: true },
  ];
  // a2 has no email, so removing a1's Admin access would leave nobody who can sign in as Admin.
  assert.throws(() => checkAdminProtection("a2", oneAdmin, "a1", { userType: "Staff", status: "Active", email: "a@example.com" }), /without an active Admin/);
  // Clearing another person's email is fine while an Admin with an email remains.
  assert.doesNotThrow(() => checkAdminProtection("a1", users, "s1", { userType: "Staff", status: "Active", email: "" }));
});
