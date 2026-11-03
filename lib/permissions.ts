// Who a task is assigned to, and what each user may do with it.
// The rules are in CLAUDE.md > Users and permissions > Task assignment.
//
// This file only calculates. It never talks to Airtable or reads cookies, so
// it can be tested on its own (see permissions.test.ts). lib/access.ts
// re-exports everything here for the pages and server actions.

export type UserType = "Admin" | "Leadership" | "Staff" | "";

/** The parts of a user the rules need. */
export type PermissionUser = {
  id: string;
  userType: UserType;
  roleIds: string[]; // Users → Roles (Role record IDs)
};

/** The parts of a task the rules need. */
export type PermissionTask = {
  projectId: string;
  ownerIds: string[]; // Work → Owner (User record IDs)
  assignedRoleIds: string[]; // Work → Assigned Roles (Role record IDs)
  assignedUserTypes: string[]; // Work → Assigned User Type ("Admin" / "Staff" / "Leadership")
};

export function isOwner(user: PermissionUser, task: Pick<PermissionTask, "ownerIds">): boolean {
  return task.ownerIds.includes(user.id);
}

/**
 * Task assignment rule 2: the task is assigned to this user if ANY of these holds:
 *  a) the user is one of the task's Owners
 *  b) the user holds one of the task's Assigned Roles
 *  c) the user's user type (Rights) is one of the task's Assigned User Types
 * Admins are NOT treated as assigned to everything (rule 4); see canUpdateTask etc.
 */
export function isAssigned(user: PermissionUser, task: PermissionTask): boolean {
  if (isOwner(user, task)) return true;
  if (task.assignedRoleIds.some((roleId) => user.roleIds.includes(roleId))) return true;
  if (user.userType && task.assignedUserTypes.includes(user.userType)) return true;
  return false;
}

/** True if the task is assigned to anyone at all (a person, a role or a user type). */
export function hasAssignment(task: PermissionTask): boolean {
  return (
    task.ownerIds.length > 0 || task.assignedRoleIds.length > 0 || task.assignedUserTypes.length > 0
  );
}

export function canSeeAllProjects(user: PermissionUser): boolean {
  // ASSUMPTION: the "admin turns it on" switch for Staff does not exist yet,
  // so Staff do not see All projects for now.
  return user.userType === "Admin" || user.userType === "Leadership";
}

/**
 * Mark done / reopen, and edit the link.
 * Rule 3: everyone the task is assigned to can update it. Rule 4: Admins can edit any task.
 */
export function canUpdateTask(user: PermissionUser, task: PermissionTask): boolean {
  return user.userType === "Admin" || isAssigned(user, task);
}

/** True if at least one task in this project is assigned to the user. */
export function worksOnProject(
  user: PermissionUser,
  projectId: string,
  allTasks: PermissionTask[],
): boolean {
  return allTasks.some((t) => t.projectId === projectId && isAssigned(user, t));
}

/**
 * Add a note. Admin and Leadership: any task.
 * Staff: tasks assigned to them, and tasks in projects they work on
 * (at least one task in that project is assigned to them).
 */
export function canAddNote(
  user: PermissionUser,
  task: PermissionTask,
  allTasks: PermissionTask[],
): boolean {
  if (user.userType === "Admin" || user.userType === "Leadership") return true;
  if (isAssigned(user, task)) return true;
  return worksOnProject(user, task.projectId, allTasks);
}

/** Open the task page. Same rule as adding a note. */
export function canViewTask(
  user: PermissionUser,
  task: PermissionTask,
  allTasks: PermissionTask[],
): boolean {
  return canAddNote(user, task, allTasks);
}
