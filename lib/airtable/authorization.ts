import "server-only";
import { getSignedInEmail } from "@/lib/access";
import { hasSignInCredentials } from "@/lib/auth-options";
import { findSignInUser } from "@/lib/sign-in";
import { fieldIds, fieldString, getRecord, listAllRecords } from "./client";
import { FIELDS, TABLES } from "./ids";
import { toAppUser } from "./load-app-data";

/**
 * Fresh records for every mutation: a removed team member immediately loses delegated access.
 * The viewer is the person signed in with Google, looked up in the Users table read just now,
 * so a deactivated user or a changed user type applies to this very submission.
 * `managementUsers` is every user with Managed By (Task assignment rule 6).
 */
export async function freshViewerAndUsers() {
  const email = await getSignedInEmail();
  if (!email) throw new Error("Please sign in again.");
  const users = (await listAllRecords(TABLES.users)).map(toAppUser);
  const result = findSignInUser(users, email);
  const viewer = result.ok ? users.find(u => u.id === result.userId) : undefined;
  if (!viewer) throw new Error("Your account does not have access (not on the user list, not active, or no valid user type).");
  return { viewer, users, managementUsers: users };
}

export async function freshTaskContext(taskId: string) {
  const context = await freshViewerAndUsers();
  const work = await getRecord(TABLES.work, taskId);
  const W = FIELDS.work;
  return { ...context, work, task: {
    projectId: fieldIds(work.fields, W.session)[0] || "",
    ownerIds: fieldIds(work.fields, W.owner),
    assignedRoleIds: fieldIds(work.fields, W.assignedRoles),
    assignedUserTypes: fieldIds(work.fields, W.assignedUserType),
    notes: fieldString(work.fields, W.notes),
  } };
}

/**
 * Management changes used to work only in local development, until secure sign-in existed.
 * Sign-in now exists, so they work anywhere sign-in is set up. Each caller still checks
 * the signed-in user's permissions (Admin, team, owner) itself.
 */
export function requireLocalManagement() {
  if (!hasSignInCredentials()) throw new Error("Sign-in is not set up on this server, so changes are turned off.");
}
