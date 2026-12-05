// Tests for who may use the app. Run with: npm test
// Made-up users only. Nothing here calls Google or Airtable.

import assert from "node:assert/strict";
import { test } from "node:test";

import { findSignInUser, isPublicPath, normalizeEmail, safeCallbackUrl, signInAvailable, type SignInUser } from "./sign-in.ts";

const users: SignInUser[] = [
  { id: "recAdmin", email: "admin@example.com", active: true, userType: "Admin" },
  { id: "recStaff", email: "Staff@Example.com ", active: true, userType: "Staff" },
  { id: "recLead", email: "lead@example.com", active: true, userType: "Leadership" },
  { id: "recGone", email: "gone@example.com", active: false, userType: "Staff" },
  { id: "recNoType", email: "notype@example.com", active: true, userType: "" },
  { id: "recDup1", email: "dup@example.com", active: true, userType: "Staff" },
  { id: "recDup2", email: "DUP@example.com", active: true, userType: "Admin" },
  { id: "recBlank", email: "", active: true, userType: "Admin" },
];

test("an Active user with a valid user type gets their own record", () => {
  assert.deepEqual(findSignInUser(users, "admin@example.com"), { ok: true, userId: "recAdmin" });
  assert.deepEqual(findSignInUser(users, "lead@example.com"), { ok: true, userId: "recLead" });
});

test("emails match without case or surrounding spaces", () => {
  assert.equal(normalizeEmail("  Staff@Example.COM "), "staff@example.com");
  assert.deepEqual(findSignInUser(users, "staff@example.com"), { ok: true, userId: "recStaff" });
});

test("an email that is not on the list is refused; nobody is created", () => {
  assert.deepEqual(findSignInUser(users, "stranger@gmail.com"), { ok: false, reason: "not-found" });
});

test("an empty email never matches a user whose email is blank", () => {
  assert.deepEqual(findSignInUser(users, ""), { ok: false, reason: "not-found" });
  assert.deepEqual(findSignInUser(users, "   "), { ok: false, reason: "not-found" });
});

test("an Inactive user is refused", () => {
  assert.deepEqual(findSignInUser(users, "gone@example.com"), { ok: false, reason: "inactive" });
});

test("a user without a valid user type gets no default access", () => {
  assert.deepEqual(findSignInUser(users, "notype@example.com"), { ok: false, reason: "no-user-type" });
  const odd = [{ id: "recOdd", email: "odd@example.com", active: true, userType: "Owner" }];
  assert.deepEqual(findSignInUser(odd, "odd@example.com"), { ok: false, reason: "no-user-type" });
});

test("an email on two records is refused, even if one of them is an Admin", () => {
  assert.deepEqual(findSignInUser(users, "dup@example.com"), { ok: false, reason: "duplicate" });
});

test("deactivating or changing a user takes effect on the next check", () => {
  const before = [{ id: "recX", email: "x@example.com", active: true, userType: "Admin" }];
  assert.equal(findSignInUser(before, "x@example.com").ok, true);
  const after = [{ ...before[0], active: false }];
  assert.deepEqual(findSignInUser(after, "x@example.com"), { ok: false, reason: "inactive" });
});

test("sign-in works only on the configured address", () => {
  assert.equal(signInAvailable("http://localhost:3000", "localhost:3000", true), true);
  assert.equal(signInAvailable("https://nmu.netlify.app", "nmu.netlify.app", true), true);
  // A deploy preview has a different address, so it gets no sign-in.
  assert.equal(signInAvailable("https://nmu.netlify.app", "deploy-preview-15--nmu.netlify.app", true), false);
  // Missing setup means no sign-in, never a way around it.
  assert.equal(signInAvailable(undefined, "nmu.netlify.app", true), false);
  assert.equal(signInAvailable("https://nmu.netlify.app", "nmu.netlify.app", false), false);
  assert.equal(signInAvailable("not a url", "nmu.netlify.app", true), false);
  assert.equal(signInAvailable("http://localhost:3000", null, true), false);
});

test("only the login page and the sign-in endpoints are public", () => {
  assert.equal(isPublicPath("/login"), true);
  assert.equal(isPublicPath("/api/auth/callback/google"), true);
  for (const path of ["/", "/my-work", "/projects", "/projects/new", "/tasks/rec123", "/templates", "/team", "/users", "/calendar", "/calendar/sync", "/login-extra", "/api/other"]) {
    assert.equal(isPublicPath(path), false, path);
  }
});

test("after sign-in, people go back to the page they asked for, inside the app only", () => {
  assert.equal(safeCallbackUrl("/tasks/rec123"), "/tasks/rec123");
  assert.equal(safeCallbackUrl("/calendar?month=2026-12&who=everyone"), "/calendar?month=2026-12&who=everyone");
  for (const bad of [undefined, "", "https://example.com", "//example.com", "/\\example.com", "/\t/example.com", "/login", "/login?error=failed", "/api/auth/signout"]) {
    assert.equal(safeCallbackUrl(bad), "/my-work", String(bad));
  }
});

