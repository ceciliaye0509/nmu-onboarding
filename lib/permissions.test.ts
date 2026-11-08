// Tests for the Task assignment rules (CLAUDE.md > Task assignment) and the
// due date order. Run with: npm test
// These use made-up records only. They never call Airtable.

import assert from "node:assert/strict";
import { test } from "node:test";

import { chooseDueDate } from "./dates.ts";
import {
  canAddNote,
  canManageTask,
  canEditTaskContent,
  canCreateTaskForOwner,
  isManagedStaff,
  canSeeAllProjects,
  canOpenProjectsPage,
  canUpdateTask,
  canViewTask,
  canViewProject,
  hasAssignment,
  isAssigned,
  type PermissionTask,
  type PermissionUser,
} from "./permissions.ts";

// Made-up users. Role IDs stand in for Roles records.
const willy: PermissionUser = { id: "userWilly", userType: "Admin", roleIds: ["rolePM"] };
const jane: PermissionUser = { id: "userJane", userType: "Staff", roleIds: ["roleGW"] };
// Taylor is the Executive Director: the only Leadership user who sees every project.
const taylor: PermissionUser = { id: "userTaylor", userType: "Leadership", roleIds: ["roleED"], isExecutiveDirector: true };
// Morgan is another Leadership user (Operations Director): scoped project visibility.
const morgan: PermissionUser = { id: "userMorgan", userType: "Leadership", roleIds: ["roleOD"], active: true };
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

test("viewing and notes: Staff can read every task but only edit their own (Decided Nov 6)", () => {
  const all = [forGrantWriter, forProgramManager, forPMInProjectB];
  // Decided Nov 6: participation grants read-only access to other tasks.
  assert.equal(canViewTask(jane, forProgramManager, all), true);
  assert.equal(canAddNote(jane, forProgramManager, all), false);
  // Other projects are readable too, but never editable.
  assert.equal(canViewTask(jane, forPMInProjectB, all), true);
  assert.equal(canAddNote(jane, forPMInProjectB, all), false);
  assert.equal(canUpdateTask(jane, forPMInProjectB), false);
  // Sam has no tasks anywhere but can still read.
  assert.equal(canViewTask(sam, forProgramManager, all), true);
  assert.equal(canAddNote(sam, forProgramManager, all), false);
  // An inactive Staff member sees nothing.
  assert.equal(canViewTask({ ...jane, active: false }, forProgramManager, all), false);
  // Her own task stays editable.
  assert.equal(canAddNote(jane, forGrantWriter, all), true);
});

test("Admin and the Executive Director can view all tasks; notes require editing rights", () => {
  const all = [forPMInProjectB];
  assert.equal(canViewTask(willy, forPMInProjectB, all), true);
  assert.equal(canViewTask(taylor, forPMInProjectB, all), true);
  assert.equal(canAddNote(taylor, forPMInProjectB, all), false);
});

test("Leadership manages Staff tasks through Owner, Assigned Roles or Assigned User Type", () => {
  const managed = { ...jane, managedByIds: [taylor.id], active: true };
  assert.equal(isManagedStaff(taylor, managed), true);
  for (const work of [ownedByJane, forGrantWriter, forAllStaff, forPMAndGW]) {
    assert.equal(canManageTask(taylor, work, [managed]), true);
    assert.equal(canUpdateTask(taylor, work, [managed]), true);
    assert.equal(canAddNote(taylor, work, [], [managed]), true);
  }
  assert.equal(canManageTask(taylor, forProgramManager, [managed]), false);
  assert.equal(canManageTask(taylor, nobody, [managed]), false);
});

test("removing a Staff member revokes delegated access without falling back to all Staff", () => {
  const managed = { ...jane, managedByIds: [taylor.id] };
  assert.equal(canManageTask(taylor, ownedByJane, [managed]), true);
  assert.equal(canManageTask(taylor, ownedByJane, [{ ...managed, managedByIds: [] }]), false);
  assert.equal(canManageTask(taylor, ownedByJane, []), false);
});

test("Leadership's own tasks allow completion/reopen but not details, notes or links", () => {
  const own = task({ ownerIds: [taylor.id] });
  assert.equal(canUpdateTask(taylor, own), true);
  assert.equal(canManageTask(taylor, own, [taylor]), false);
  assert.equal(canEditTaskContent(taylor, own, [taylor]), false);
  assert.equal(canAddNote(taylor, own, [], [taylor]), false);
});

test("delegation cannot target Admin/Leadership users or inactive Staff", () => {
  for (const candidate of [{ ...willy, managedByIds: [taylor.id] }, { ...taylor, managedByIds: [taylor.id] }, { ...jane, managedByIds: [taylor.id], active: false }]) {
    assert.equal(isManagedStaff(taylor, candidate), false);
    assert.equal(canManageTask(taylor, task({ ownerIds: [candidate.id] }), [candidate]), false);
  }
  assert.equal(canManageTask({ ...taylor, active: false }, ownedByJane, [{ ...jane, managedByIds: [taylor.id] }]), false);
});

test("one manager's removal does not revoke another manager's membership", () => {
  const another = { ...taylor, id: "otherLeader" };
  const staff = { ...jane, managedByIds: [another.id] };
  assert.equal(canManageTask(taylor, ownedByJane, [staff]), false);
  assert.equal(canManageTask(another, ownedByJane, [staff]), true);
});

test("creating tasks: Admin any active owner, Leadership managed Staff, Staff only self in own projects", () => {
  const staff = { ...jane, managedByIds: [taylor.id] };
  assert.equal(canCreateTaskForOwner(willy, taylor, "projectB", []), true);
  assert.equal(canCreateTaskForOwner(taylor, staff, "projectB", []), true);
  assert.equal(canCreateTaskForOwner(taylor, sam, "projectB", []), false);
  assert.equal(canCreateTaskForOwner(taylor, willy, "projectB", []), false);
  assert.equal(canCreateTaskForOwner(taylor, taylor, "projectB", []), false);
  assert.equal(canCreateTaskForOwner(jane, jane, "projectA", [forGrantWriter]), true);
  assert.equal(canCreateTaskForOwner(jane, sam, "projectA", [forGrantWriter]), false);
  assert.equal(canCreateTaskForOwner(jane, jane, "projectB", [forGrantWriter]), false);
});

test("Every active Admin, Leadership and Staff user can see every project (Decided Nov 6)", () => {
  for (const user of [willy, taylor, morgan, jane, sam]) assert.equal(canSeeAllProjects(user), true);
  assert.equal(canSeeAllProjects({ ...morgan, active: false }), false);
  assert.equal(canSeeAllProjects({ ...jane, active: false }), false);
  assert.equal(canSeeAllProjects({ ...jane, userType: "" }), false);
});

test("Projects page: Admin, Leadership and active Staff", () => {
  assert.equal(canOpenProjectsPage(willy), true);
  assert.equal(canOpenProjectsPage(taylor), true);
  assert.equal(canOpenProjectsPage(morgan), true);
  assert.equal(canOpenProjectsPage(jane), true);
  assert.equal(canOpenProjectsPage({ ...jane, active: false }), false);
});

test("Leadership can read every project and task, but editing is still limited to own and team tasks", () => {
  const myStaff = { ...jane, managedByIds: [morgan.id], active: true };
  const users = [willy, morgan, myStaff, sam];
  const all = [forGrantWriter, forProgramManager, forPMInProjectB];
  assert.equal(canViewProject(morgan, "projectA", all, users), true);
  assert.equal(canViewProject(morgan, "projectB", all, users), true);
  assert.equal(canViewTask(morgan, forPMInProjectB, all, users), true);
  // Reading is not editing.
  assert.equal(canAddNote(morgan, forPMInProjectB, all, users), false);
  assert.equal(canManageTask(morgan, forPMInProjectB, users), false);
  assert.equal(canUpdateTask(morgan, forPMInProjectB, users), false);
  // Team tasks stay manageable.
  assert.equal(canManageTask(morgan, forGrantWriter, users), true);
});

test("a leader cannot use a template preset to bypass the permitted owner scope", () => {
  const staff = { ...jane, managedByIds: [taylor.id], active: true };
  const anotherLeader = { ...taylor, id: "anotherLeader" };
  assert.equal(canCreateTaskForOwner(taylor, staff, "projectA", []), true);
  for (const owner of [taylor, anotherLeader, willy, sam, { ...staff, active: false }, { ...staff, managedByIds: [] }]) {
    assert.equal(canCreateTaskForOwner(taylor, owner, "projectA", []), false);
  }
});

test("project details: Staff, Admin and the Executive Director can view every project", () => {
  const all = [forGrantWriter, forProgramManager, forPMInProjectB];
  assert.equal(canViewProject(jane, "projectA", all), true);
  assert.equal(canViewProject(jane, "projectB", all), true);
  assert.equal(canViewProject(sam, "projectA", all), true);
  assert.equal(canViewProject({ ...sam, active: false }, "projectA", all), false);
  assert.equal(canViewProject(willy, "projectB", all), true);
  assert.equal(canViewProject(taylor, "projectB", all), true);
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
