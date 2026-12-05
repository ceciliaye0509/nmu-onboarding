import "server-only";
import { getSignedInEmail } from "@/lib/access";
import { findSignInUser } from "@/lib/sign-in";
import { fieldIds, fieldString, getRecord, listAllRecords } from "./client";
import { FIELDS, TABLES } from "./ids";
import { toAppUser } from "./load-app-data";

/**
 * Fresh records for every mutation: a removed team member immediately loses delegated access.
 * The viewer is the person signed in with Google, looked up in the Users table read just now,
 * so a deactivated user or a changed user type applies to this very submission.
 * `managementUsers` is every user with Managed By (Task assignment rule 6).
 * Each action then checks what this viewer may do (lib/permissions.ts).
 */
export async function freshViewerAndUsers() {
  const email = await getSignedInEmail();
  if (!email) throw new Error("Your sign-in has expired. Reload the page and sign in again.");
  const users = (await listAllRecords(TABLES.users)).map(toAppUser);
  const result = findSignInUser(users, email);
  const viewer = result.ok ? users.find(u => u.id === result.userId) : undefined;
  if (!viewer) throw new Error("Your account does not have access (not on the user list, not Active, or no Access set). Ask an Admin.");
  return { viewer, users, managementUsers: users };
}

/** Like freshViewerAndUsers, for Admin-only changes. */
export async function freshAdmin(action: string) {
  const context = await freshViewerAndUsers();
  if (context.viewer.userType !== "Admin") throw new Error(`Only Admins can ${action}.`);
  return context;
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
