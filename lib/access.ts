import "server-only";

import { cookies } from "next/headers";

import type { AppUser, Task } from "@/lib/airtable/load-app-data";

// TEMPORARY until Google sign-in (build stage 4).
// The person picks who they are from the "Viewing as" menu, and we keep the
// chosen Users record ID in this cookie. Anyone can pick anyone, so this is
// for the demo and testing only. When sign-in is added, replace
// getViewerId() with the signed-in user's ID and keep the rules below.
export const VIEW_AS_COOKIE = "nmu_view_as";

export async function getViewerId(): Promise<string> {
  const store = await cookies();
  return store.get(VIEW_AS_COOKIE)?.value || "";
}

/** The current user, or null if none is picked or the user is not Active. */
export async function getViewer(users: AppUser[]): Promise<AppUser | null> {
  const id = await getViewerId();
  return users.find((u) => u.id === id && u.active) || null;
}

// Rules from CLAUDE.md > Users and permissions.
// Every server action checks these again; hiding a button is not enough.

export function canSeeAllProjects(user: AppUser): boolean {
  // ASSUMPTION: the "admin turns it on" switch for Staff does not exist yet,
  // so Staff do not see All projects for now.
  return user.userType === "Admin" || user.userType === "Leadership";
}

export function isOwner(user: AppUser, task: Pick<Task, "ownerIds">): boolean {
  return task.ownerIds.includes(user.id);
}

/** Mark done / reopen, and edit the link. */
export function canUpdateTask(user: AppUser, task: Pick<Task, "ownerIds">): boolean {
  return user.userType === "Admin" || isOwner(user, task);
}

/**
 * Add a note. Admin: any task. Leadership: any task.
 * Staff: tasks in projects they work on (they own at least one task there).
 */
export function canAddNote(
  user: AppUser,
  task: Pick<Task, "ownerIds" | "projectId">,
  allTasks: Pick<Task, "ownerIds" | "projectId">[],
): boolean {
  if (user.userType === "Admin" || user.userType === "Leadership") return true;
  if (isOwner(user, task)) return true;
  return allTasks.some((t) => t.projectId === task.projectId && isOwner(user, t));
}

/** Open the task page. Staff: tasks in projects they work on. */
export function canViewTask(
  user: AppUser,
  task: Pick<Task, "ownerIds" | "projectId">,
  allTasks: Pick<Task, "ownerIds" | "projectId">[],
): boolean {
  return canAddNote(user, task, allTasks);
}
