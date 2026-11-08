import "server-only";

import { cookies } from "next/headers";

import type { AppUser } from "@/lib/airtable/load-app-data";

// The permission rules live in lib/permissions.ts (no Airtable, no cookies),
// so `npm test` can check them. Pages and actions import them from here.
export {
  canAddNote,
  canAdministerTask,
  canWorkOnTask,
  leaderManagesTask,
  canEditTaskContent,
  canCreateTaskForOwner,
  canSeeAllProjects,
  canOpenProjectsPage,
  canUpdateTask,
  canViewTask,
  canViewProject,
  hasAssignment,
  isAssigned,
  isOwner,
  isManagedStaff,
  worksOnProject,
} from "./permissions";

// TEMPORARY until Google sign-in (build stage 4).
// The person picks who they are from the "Viewing as" menu, and we keep the
// chosen Users record ID in this cookie. Anyone can pick anyone, so this is
// for the demo and testing only. When sign-in is added, replace
// getViewerId() with the signed-in user's ID and keep the rules in
// lib/permissions.ts.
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
