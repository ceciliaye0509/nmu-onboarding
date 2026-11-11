import "server-only";

import { getServerSession } from "next-auth";

import { listPageRecords } from "@/lib/airtable/client";
import { TABLES } from "@/lib/airtable/ids";
import { toAppUser, type AppUser } from "@/lib/airtable/load-app-data";
import { authOptions } from "@/lib/auth-options";
import { findSignInUser } from "@/lib/sign-in";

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

// The current user is the person signed in with Google (build stage 4).
// The session only proves their email. Their Users record, user type and roles
// are looked up in Airtable on every request, so a deactivated user or a
// changed user type takes effect on the next page load or form submission.
// The rules themselves stay in lib/permissions.ts.

/** The verified email of the signed-in person, or "" if nobody is signed in. */
export async function getSignedInEmail(): Promise<string> {
  const session = await getServerSession(authOptions);
  return session?.user?.email ?? "";
}

/**
 * The signed-in person's Users record ID, or "" if nobody is signed in or
 * they may not use the app (not on the list, Inactive, duplicate email or no
 * valid user type). Reads the Users table for this request.
 */
export async function getViewerId(): Promise<string> {
  const email = await getSignedInEmail();
  if (!email) return "";
  const users = (await listPageRecords(TABLES.users)).map(toAppUser);
  const result = findSignInUser(users, email);
  return result.ok ? result.userId : "";
}

/** The current user from an already loaded user list, or null (same rules as getViewerId). */
export async function getViewer(users: AppUser[]): Promise<AppUser | null> {
  const email = await getSignedInEmail();
  if (!email) return null;
  const result = findSignInUser(users, email);
  return result.ok ? users.find((u) => u.id === result.userId) ?? null : null;
}
