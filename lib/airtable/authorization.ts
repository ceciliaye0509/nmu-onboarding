import "server-only";
import { getViewerId } from "@/lib/access";
import { fieldIds, fieldString, getRecord, listAllRecords } from "./client";
import { FIELDS, TABLES } from "./ids";
import { toAppUser } from "./load-app-data";
import { managementOpen } from "@/lib/management";

/**
 * Fresh records for every mutation: a removed team member immediately loses delegated access.
 * `managementUsers` is every user with Managed By, so Leadership can work on (done, reopen,
 * notes, links) their team's Staff tasks on the live site too (Task assignment rule 6).
 * Admin-only writes are still gated by requireLocalManagement().
 */
export async function freshViewerAndUsers() {
  const viewerId = await getViewerId();
  if (!/^rec[A-Za-z0-9]{14}$/.test(viewerId)) throw new Error("Choose a user from Viewing as first.");
  const users = (await listAllRecords(TABLES.users)).map(toAppUser);
  const viewer = users.find(u => u.id === viewerId);
  if (!viewer?.active || !viewer.userType) throw new Error("This user is not active or has no access type set (Admin, Leadership or Staff).");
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

export function requireLocalManagement() {
  if (!managementOpen()) throw new Error("Management changes are available in local development until secure sign-in is added.");
}
