// Tests for the Task assignment rules (CLAUDE.md > Task assignment) and the
// due date order. Run with: npm test
// These use made-up records only. They never call Airtable.

import assert from "node:assert/strict";
import { test } from "node:test";

import { chooseDueDate } from "./dates.ts";
import {
  canAddNote,
  canSeeAllProjects,
  canUpdateTask,
  canViewTask,
  hasAssignment,
  isAssigned,
  type PermissionTask,
  type PermissionUser,
} from "./permissions.ts";

// Made-up users. Role IDs stand in for Roles records.
const willy: PermissionUser = { id: "userWilly", userType: "Admin", roleIds: ["rolePM"] };
const jane: PermissionUser = { id: "userJane", userType: "Staff", roleIds: ["roleGW"] };
const taylor: PermissionUser = { id: "userTaylor", userType: "Leadership", roleIds: ["roleED"] };
const sam: PermissionUser = { id: "userSam", userType: "Staff", roleIds: [] };

function task(fields: Partial<PermissionTask>): PermissionTask {
  return { projectId: "projectA", ownerIds: [], assignedRoleIds: [], assignedUserTypes: [], ...fields };
}

const ownedByJane = task({ ownerIds: ["userJane"] });
const forProgramManager = task({ assignedRoleIds: ["rolePM"] });
const forGrantWriter = task({ assignedRoleIds: ["roleGW"] });
const forPMAndGW = task({ assignedRoleIds: ["rolePM", "roleGW"] });
const forAllStaff = task({ assignedUserTypes: ["Staff"] });
const forPMInProjectB = task({ projectId: "projectB", assignedRoleIds: ["rolePM"] });
const nobody = task({});

test("assigned as an Owner", () => {
  assert.equal(isAssigned(jane, ownedByJane), true);
  assert.equal(isAssigned(sam, ownedByJane), false);
});

test("assigned through a role", () => {
  assert.equal(isAssigned(willy, forProgramManager), true);
  assert.equal(isAssigned(jane, forProgramManager), false);
  assert.equal(isAssigned(jane, forGrantWriter), true);
  // A task with several roles is assigned to everyone holding any of them.
  assert.equal(isAssigned(willy, forPMAndGW), true);
  assert.equal(isAssigned(jane, forPMAndGW), true);
  assert.equal(isAssigned(taylor, forPMAndGW), false);
});

test("assigned through a user type", () => {
  assert.equal(isAssigned(jane, forAllStaff), true);
  assert.equal(isAssigned(sam, forAllStaff), true);
  assert.equal(isAssigned(willy, forAllStaff), false);
  assert.equal(isAssigned(taylor, forAllStaff), false);
});

test("a user with no user type is never assigned by user type", () => {
  const noType: PermissionUser = { id: "userX", userType: "", roleIds: [] };
  assert.equal(isAssigned(noType, task({ assignedUserTypes: [""] })), false);
});

test("rule 4: an Admin is not assigned to every task", () => {
  assert.equal(isAssigned(willy, forGrantWriter), false);
  assert.equal(isAssigned(willy, nobody), false);
});

test("hasAssignment", () => {
  assert.equal(hasAssignment(nobody), false);
  assert.equal(hasAssignment(ownedByJane), true);
  assert.equal(hasAssignment(forProgramManager), true);
  assert.equal(hasAssignment(forAllStaff), true);
});

test("updating a task: assigned users and Admins", () => {
  assert.equal(canUpdateTask(jane, forGrantWriter), true);
  assert.equal(canUpdateTask(jane, forAllStaff), true);
  assert.equal(canUpdateTask(jane, forProgramManager), false);
  assert.equal(canUpdateTask(willy, forGrantWriter), true); // Admin: any task
  assert.equal(canUpdateTask(taylor, forGrantWriter), false); // Leadership: only assigned tasks
});

test("viewing and notes: Staff only in projects they work on", () => {
  const all = [forGrantWriter, forProgramManager, forPMInProjectB];
  // Jane works on project A (a Grant Writer task), so she can view and note other tasks there.
  assert.equal(canViewTask(jane, forProgramManager, all), true);
  assert.equal(canAddNote(jane, forProgramManager, all), true);
  // She has nothing in project B, so a task there assigned only to other roles is closed to her.
  assert.equal(canViewTask(jane, forPMInProjectB, all), false);
  assert.equal(canAddNote(jane, forPMInProjectB, all), false);
  // Sam has no tasks in either project.
  assert.equal(canViewTask(sam, forProgramManager, all), false);
});

test("viewing and notes: Admin and Leadership on any task", () => {
  const all = [forPMInProjectB];
  assert.equal(canViewTask(willy, forPMInProjectB, all), true);
  assert.equal(canViewTask(taylor, forPMInProjectB, all), true);
  assert.equal(canAddNote(taylor, forPMInProjectB, all), true);
});

test("All projects: Admin and Leadership only", () => {
  assert.equal(canSeeAllProjects(willy), true);
  assert.equal(canSeeAllProjects(taylor), true);
  assert.equal(canSeeAllProjects(jane), false);
});

test("due date: Due Date (Saved) comes first", () => {
  assert.equal(
    chooseDueDate({ saved: "2027-01-10", startDate: "2027-02-26", days: 112, formula: "2026-11-05" }),
    "2027-01-10",
  );
});

test("due date: without Due Date (Saved), use Day 1 − Days", () => {
  assert.equal(chooseDueDate({ saved: "", startDate: "2026-09-17", days: 112, formula: "" }), "2026-05-28");
  assert.equal(chooseDueDate({ saved: "", startDate: "2026-09-17", days: -12, formula: "" }), "2026-09-29");
  // A Saved value that is not a date is ignored.
  assert.equal(chooseDueDate({ saved: "soon", startDate: "2026-09-17", days: 0, formula: "" }), "2026-09-17");
});

test("due date: last resort is the Due Date formula, date part only", () => {
  assert.equal(
    chooseDueDate({ saved: "", startDate: "", days: undefined, formula: "2026-05-28T00:00:00.000Z" }),
    "2026-05-28",
  );
  assert.equal(chooseDueDate({ saved: "", startDate: "", days: undefined, formula: "" }), "");
});
