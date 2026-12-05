import "server-only";

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { cache } from "react";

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

/** The verified email of the signed-in person, or "" if nobody is signed in. Read once per request. */
export const getSignedInEmail = cache(async (): Promise<string> => {
  const session = await getServerSession(authOptions);
  return session?.user?.email ?? "";
});

/**
 * Why the signed-in person may or may not use the app, from the Users table
 * pages use (kept up to 5 minutes; changes made in the app apply at once).
 * Form submissions re-read Users from Airtable instead (lib/airtable/authorization.ts).
 */
export async function checkSignedInUser() {
  const email = await getSignedInEmail();
  if (!email) return { email, result: null };
  const users = (await listPageRecords(TABLES.users)).map(toAppUser);
  return { email, result: findSignInUser(users, email) };
}

/** The current user from an already loaded user list, or null (nobody signed in, or no access). */
export async function getViewer(users: AppUser[]): Promise<AppUser | null> {
  const email = await getSignedInEmail();
  if (!email) return null;
  const result = findSignInUser(users, email);
  return result.ok ? users.find((u) => u.id === result.userId) ?? null : null;
}

/**
 * The current user, for pages. Anyone without access goes to the login page,
 * which says why (not on the user list, Inactive, …) and offers Sign out.
 * Call it outside try/catch: redirect() works by throwing.
 */
export async function requireViewer(users: AppUser[]): Promise<AppUser> {
  const viewer = await getViewer(users);
  if (!viewer) redirect("/login");
  return viewer;
}
