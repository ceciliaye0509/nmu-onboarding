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
  managedByIds?: string[]; // Users → Managed By; no implicit all-staff fallback
  active?: boolean;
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

/**
 * Every active user can read every project and task (NMU, Nov 6). This never
 * grants editing (see canWorkOnTask and canAdministerTask).
 */
export function canSeeAllProjects(user: PermissionUser): boolean {
  return user.active !== false && (user.userType === "Admin" || user.userType === "Leadership" || user.userType === "Staff");
}

/** The Projects page: every active user (NMU, Nov 6), read-only outside what they may edit. */
export function canOpenProjectsPage(user: PermissionUser): boolean {
  return canSeeAllProjects(user);
}

/** Membership is explicit. Removing the last Staff member keeps the team empty. */
export function isManagedStaff(leader: PermissionUser, staff: PermissionUser): boolean {
  return leader.active !== false && leader.userType === "Leadership" && staff.userType === "Staff" &&
    staff.active !== false && !!staff.managedByIds?.includes(leader.id);
}

/**
 * True if the task is assigned (by any Task assignment rule) to an active Staff
 * member on this Leadership user's team (Users → Managed By). Task assignment rule 6.
 */
export function leaderManagesTask(user: PermissionUser, task: PermissionTask, users: PermissionUser[] = []): boolean {
  return users.some((staff) => isManagedStaff(user, staff) && isAssigned(staff, task));
}

/**
 * Working on a task: mark done or reopen, add notes, edit the link.
 * Admin (any task), anyone the task is assigned to (any user type), or a
 * Leadership user managing an assigned Staff member. NMU Nov 6; Team 5 Nov 7.
 * Pass every user (with Managed By) as `users` so the Leadership rule can apply.
 */
export function canWorkOnTask(user: PermissionUser, task: PermissionTask, users: PermissionUser[] = []): boolean {
  if (user.active === false || !user.userType) return false;
  return user.userType === "Admin" || isAssigned(user, task) || leaderManagesTask(user, task, users);
}

/**
 * Administering a task: reassign it, change its due date, name or task type.
 * Admin only (Nov 7). Leadership cannot do this, even on their team's tasks.
 */
export function canAdministerTask(user: PermissionUser): boolean {
  return user.active !== false && user.userType === "Admin";
}

/** Mark done / reopen. Same rule as canWorkOnTask. */
export function canUpdateTask(user: PermissionUser, task: PermissionTask, users: PermissionUser[] = []): boolean {
  return canWorkOnTask(user, task, users);
}

/** Notes and links. Same rule as canWorkOnTask. */
export function canEditTaskContent(user: PermissionUser, task: PermissionTask, users: PermissionUser[] = []): boolean {
  return canWorkOnTask(user, task, users);
}

/**
 * Adding a task to a project (CLAUDE.md > Users and permissions, "Add new tasks"):
 * Admin for any active owner; Staff only for themselves in a project they work on;
 * Leadership cannot add tasks (Nov 7).
 */
export function canCreateTaskForOwner(user: PermissionUser, owner: PermissionUser, projectId: string, tasks: PermissionTask[]): boolean {
  if (user.active === false || owner.active === false || !owner.userType) return false;
  if (user.userType === "Admin") return true;
  return user.userType === "Staff" && owner.id === user.id && worksOnProject(user, projectId, tasks);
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
 * Project visibility (read-only). Every active Admin, Leadership and Staff user
 * can open every project. Parameters beyond `user` are kept so callers do not change.
 */
export function canViewProject(
  user: PermissionUser,
  _projectId: string,
  _allTasks: PermissionTask[],
  _users: PermissionUser[] = [],
): boolean {
  return canSeeAllProjects(user);
}

/** Notes use the same rule as canWorkOnTask, independently of read-only project participation. */
export function canAddNote(
  user: PermissionUser,
  task: PermissionTask,
  _allTasks: PermissionTask[],
  users: PermissionUser[] = [],
): boolean {
  return canWorkOnTask(user, task, users);
}

/** Viewing project tasks does not grant editing access to those tasks. */
export function canViewTask(
  user: PermissionUser,
  _task: PermissionTask,
  _allTasks: PermissionTask[],
  _users: PermissionUser[] = [],
): boolean {
  return canSeeAllProjects(user);
}
