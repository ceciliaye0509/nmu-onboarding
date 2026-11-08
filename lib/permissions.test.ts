// Tests for the Task assignment rules (CLAUDE.md > Users and permissions and
// Task assignment) and the due date order. Run with: npm test
// These use made-up records only. They never call Airtable.

import assert from "node:assert/strict";
import { test } from "node:test";

import { chooseDueDate } from "./dates.ts";
import {
  canAddNote,
  canAdministerTask,
  canCreateTaskForOwner,
  canEditTaskContent,
  canOpenProjectsPage,
  canSeeAllProjects,
  canUpdateTask,
  canViewProject,
  canViewTask,
  canWorkOnTask,
  hasAssignment,
  isAssigned,
  isManagedStaff,
  leaderManagesTask,
  type PermissionTask,
  type PermissionUser,
} from "./permissions.ts";

// Made-up users. Role IDs stand in for Roles records.
const willy: PermissionUser = { id: "userWilly", userType: "Admin", roleIds: ["rolePM"] };
const jane: PermissionUser = { id: "userJane", userType: "Staff", roleIds: ["roleGW"] };
const taylor: PermissionUser = { id: "userTaylor", userType: "Leadership", roleIds: ["roleED"] };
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

// Every "work on a task" check (done/reopen, notes, link) must agree.
function worksOn(user: PermissionUser, t: PermissionTask, users: PermissionUser[] = []): boolean {
  const results = [
    canWorkOnTask(user, t, users),
    canUpdateTask(user, t, users),
    canEditTaskContent(user, t, users),
    canAddNote(user, t, [], users),
  ];
  assert.ok(results.every((r) => r === results[0]), "work-on checks disagree");
  return results[0];
}

// ---- Who a task is assigned to (Task assignment rule 2) ----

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

// ---- Viewing: everyone sees everything (NMU, Nov 6) ----

test("every active user can see every project and task", () => {
  const all = [forGrantWriter, forProgramManager, forPMInProjectB];
  for (const user of [willy, taylor, morgan, jane, sam]) {
    assert.equal(canSeeAllProjects(user), true);
    assert.equal(canOpenProjectsPage(user), true);
    assert.equal(canViewProject(user, "projectB", all), true);
    assert.equal(canViewTask(user, forPMInProjectB, all), true);
  }
});

test("inactive users and users without a user type see nothing", () => {
  for (const user of [{ ...jane, active: false }, { ...morgan, active: false }, { ...jane, userType: "" as const }]) {
    assert.equal(canSeeAllProjects(user), false);
    assert.equal(canViewTask(user, forGrantWriter, []), false);
    assert.equal(worksOn(user, ownedByJane), false);
  }
});

// ---- Working on a task: done/reopen, notes, links ----

test("Admin can work on any task", () => {
  for (const t of [forGrantWriter, forPMInProjectB, nobody]) assert.equal(worksOn(willy, t), true);
});

test("Staff can work on their own tasks only", () => {
  assert.equal(worksOn(jane, ownedByJane), true);
  assert.equal(worksOn(jane, forGrantWriter), true);
  assert.equal(worksOn(jane, forAllStaff), true);
  assert.equal(worksOn(jane, forPMAndGW), true); // shared task: either may mark it done
  assert.equal(worksOn(jane, forProgramManager), false);
  assert.equal(worksOn(jane, forPMInProjectB), false);
  assert.equal(worksOn(sam, forGrantWriter), false);
});

test("Leadership can work on their own tasks, including notes and links", () => {
  const own = task({ ownerIds: [taylor.id] });
  assert.equal(worksOn(taylor, own), true);
  assert.equal(worksOn(taylor, task({ assignedRoleIds: ["roleED"] })), true);
  assert.equal(worksOn(taylor, task({ assignedUserTypes: ["Leadership"] })), true);
  assert.equal(worksOn(taylor, forGrantWriter), false); // not assigned, no team
});

test("Leadership can work on tasks of the Staff they manage, through any assignment rule", () => {
  const managed = { ...jane, managedByIds: [taylor.id], active: true };
  assert.equal(isManagedStaff(taylor, managed), true);
  for (const t of [ownedByJane, forGrantWriter, forAllStaff, forPMAndGW]) {
    assert.equal(leaderManagesTask(taylor, t, [managed]), true);
    assert.equal(worksOn(taylor, t, [managed]), true);
  }
  assert.equal(worksOn(taylor, forProgramManager, [managed]), false);
  assert.equal(worksOn(taylor, nobody, [managed]), false);
});

test("removing a Staff member revokes the leader's editing; no fallback to all Staff", () => {
  const managed = { ...jane, managedByIds: [taylor.id] };
  assert.equal(worksOn(taylor, ownedByJane, [managed]), true);
  assert.equal(worksOn(taylor, ownedByJane, [{ ...managed, managedByIds: [] }]), false);
  assert.equal(worksOn(taylor, ownedByJane, []), false);
  // Still visible after removal.
  assert.equal(canViewTask(taylor, ownedByJane, []), true);
});

test("a shared task stays editable while another managed Staff member is assigned", () => {
  const janeManaged = { ...jane, managedByIds: [taylor.id] };
  const samManaged = { ...sam, managedByIds: [taylor.id] };
  const shared = task({ ownerIds: [jane.id, sam.id] });
  assert.equal(worksOn(taylor, shared, [{ ...janeManaged, managedByIds: [] }, samManaged]), true);
});

test("one manager's list does not affect another manager", () => {
  const another = { ...taylor, id: "otherLeader" };
  const staff = { ...jane, managedByIds: [another.id] };
  assert.equal(worksOn(taylor, ownedByJane, [staff]), false);
  assert.equal(worksOn(another, ownedByJane, [staff]), true);
});

test("delegation cannot target Admin or Leadership users or inactive Staff", () => {
  for (const candidate of [{ ...willy, managedByIds: [taylor.id] }, { ...morgan, managedByIds: [taylor.id] }, { ...jane, managedByIds: [taylor.id], active: false }]) {
    assert.equal(isManagedStaff(taylor, candidate), false);
    assert.equal(worksOn(taylor, task({ ownerIds: [candidate.id] }), [candidate]), false);
  }
  assert.equal(worksOn({ ...taylor, active: false }, ownedByJane, [{ ...jane, managedByIds: [taylor.id] }]), false);
});

// ---- Administering a task: reassign, due date, name, type (Admin only, Nov 7) ----

test("only Admins can reassign a task or change its date, name or type", () => {
  const managed = { ...jane, managedByIds: [taylor.id] };
  assert.equal(canAdministerTask(willy), true);
  assert.equal(canAdministerTask({ ...willy, active: false }), false);
  assert.equal(canAdministerTask(taylor), false); // even with a team
  assert.equal(worksOn(taylor, ownedByJane, [managed]), true);
  assert.equal(canAdministerTask(jane), false);
});

// ---- Adding tasks ----

test("adding tasks: Admin for anyone, Staff only for self in a project they work on, Leadership never", () => {
  const staff = { ...jane, managedByIds: [taylor.id] };
  assert.equal(canCreateTaskForOwner(willy, taylor, "projectB", []), true);
  assert.equal(canCreateTaskForOwner(willy, { ...jane, active: false }, "projectB", []), false);
  assert.equal(canCreateTaskForOwner(jane, jane, "projectA", [forGrantWriter]), true);
  assert.equal(canCreateTaskForOwner(jane, sam, "projectA", [forGrantWriter]), false);
  assert.equal(canCreateTaskForOwner(jane, jane, "projectB", [forGrantWriter]), false);
  for (const owner of [staff, taylor, willy, sam]) {
    assert.equal(canCreateTaskForOwner(taylor, owner, "projectA", [task({ ownerIds: [taylor.id] })]), false);
  }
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
