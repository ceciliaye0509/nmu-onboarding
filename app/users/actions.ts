"use server";

import { revalidatePath } from "next/cache";
import { managersAfterEdit } from "@/lib/team-management";
import { redirect } from "next/navigation";
import { freshViewerAndUsers, requireLocalManagement } from "@/lib/airtable/authorization";
import { createRecords, deleteRecords, fieldIds, fieldString, listAllRecords, updateRecord } from "@/lib/airtable/client";
import { FIELDS, TABLES } from "@/lib/airtable/ids";
import { checkRoleCanBeDeleted, roleUsage, validateRoleName } from "@/lib/role-admin";
import { checkAdminProtection, validateUserInput, type UserInput } from "@/lib/user-admin";
import { scheduleCalendarSync } from "@/lib/google/sync-calendars";

// Admin user management (Nov 11, Carmen). The server re-reads Users and Roles
// on every save, so permissions and the Admin protection use current data.
// Users are never deleted here, only set to Inactive.

function readInput(form: FormData): UserInput {
  return {
    firstName: String(form.get("firstName") || ""),
    lastName: String(form.get("lastName") || ""),
    email: String(form.get("email") || ""),
    userType: String(form.get("userType") || ""),
    roleIds: form.getAll("roleId").map(String),
    status: String(form.get("status") || ""),
  };
}

async function freshAdminContext() {
  requireLocalManagement();
  const { viewer, users } = await freshViewerAndUsers();
  if (viewer.userType !== "Admin") throw new Error("Only Admins can manage users.");
  const roleIds = (await listAllRecords(TABLES.roles)).map((r) => r.id);
  return { viewer, users, roleIds };
}

// Reports to (Nov 22, Cecilia Ye): Admins pick a Staff member's leaders on the
// Users page instead of a separate "Who manages whom" grid. Saved in Users >
// Managed By; only Leadership ids change, anything else in the field is kept.
function reportsTo(form: FormData, users: { id: string; active: boolean; userType: string }[], current: string[]): string[] {
  const leaderIds = users.filter((u) => u.active && u.userType === "Leadership").map((u) => u.id);
  return managersAfterEdit(current, leaderIds, form.getAll("reportsTo").map(String));
}

function toFields(input: UserInput) {
  const U = FIELDS.users;
  return {
    [U.firstName]: input.firstName,
    [U.lastName]: input.lastName,
    [U.email]: input.email,
    [U.rights]: input.userType,
    [U.roles]: input.roleIds,
    [U.status]: input.status,
  };
}

function back(params: Record<string, string>): never {
  redirect(`/users?${new URLSearchParams(params).toString()}`);
}

export async function createUser(form: FormData) {
  let name = "";
  try {
    const { viewer, users, roleIds } = await freshAdminContext();
    const input = validateUserInput(readInput(form), { users, roleIds });
    checkAdminProtection(viewer.id, users, "", input);
    const managedBy = input.userType === "Staff" ? reportsTo(form, users, []) : [];
    await createRecords(TABLES.users, [{ ...toFields(input), ...(managedBy.length ? { [FIELDS.users.managedBy]: managedBy } : {}) }]);
    name = `${input.firstName} ${input.lastName}`.trim();
  } catch (error) {
    back({ error: error instanceof Error ? error.message : "Could not add this user." });
  }
  scheduleCalendarSync(); // Google Calendar follows the change
  revalidatePath("/", "layout");
  back({ saved: `Added ${name}.` });
}

export async function updateUser(form: FormData) {
  const userId = String(form.get("userId") || "");
  let name = "";
  try {
    if (!/^rec[A-Za-z0-9]{14}$/.test(userId)) throw new Error("Choose a valid user.");
    const { viewer, users, roleIds } = await freshAdminContext();
    if (!users.some((u) => u.id === userId)) throw new Error("This user no longer exists. Reload the page.");
    const input = validateUserInput(readInput(form), { users, roleIds, editingId: userId });
    checkAdminProtection(viewer.id, users, userId, input);
    const current = users.find((u) => u.id === userId)?.managedByIds || [];
    const managedBy = input.userType === "Staff" ? { [FIELDS.users.managedBy]: reportsTo(form, users, current) } : {};
    await updateRecord(TABLES.users, userId, { ...toFields(input), ...managedBy });
    name = `${input.firstName} ${input.lastName}`.trim();
  } catch (error) {
    back({ error: error instanceof Error ? error.message : "Could not save this user.", open: userId });
  }
  scheduleCalendarSync(); // Google Calendar follows the change
  revalidatePath("/", "layout");
  back({ saved: `Saved ${name}.` });
}

// ---- Roles (Airtable Roles table), Nov 11, Carmen ----

async function freshRoles() {
  return (await listAllRecords(TABLES.roles)).map((r) => ({ id: r.id, name: fieldString(r.fields, FIELDS.roles.name) }));
}

function readRoleId(form: FormData): string {
  const roleId = String(form.get("roleId") || "");
  if (!/^rec[A-Za-z0-9]{14}$/.test(roleId)) throw new Error("Choose a valid role.");
  return roleId;
}

export async function createRole(form: FormData) {
  let name = "";
  try {
    await freshAdminContext();
    name = validateRoleName(String(form.get("roleName") || ""), await freshRoles());
    await createRecords(TABLES.roles, [{ [FIELDS.roles.name]: name }]);
  } catch (error) {
    back({ error: error instanceof Error ? error.message : "Could not add this role." });
  }
  revalidatePath("/", "layout");
  back({ saved: `Added the role ${name}.` });
}

export async function renameRole(form: FormData) {
  let name = "";
  try {
    const roleId = readRoleId(form);
    await freshAdminContext();
    const roles = await freshRoles();
    if (!roles.some((r) => r.id === roleId)) throw new Error("This role no longer exists. Reload the page.");
    name = validateRoleName(String(form.get("roleName") || ""), roles, roleId);
    await updateRecord(TABLES.roles, roleId, { [FIELDS.roles.name]: name });
  } catch (error) {
    back({ error: error instanceof Error ? error.message : "Could not rename this role." });
  }
  revalidatePath("/", "layout");
  back({ saved: `Renamed the role to ${name}.` });
}

export async function deleteRole(form: FormData) {
  let name = "";
  try {
    const roleId = readRoleId(form);
    const { users } = await freshAdminContext();
    const role = (await freshRoles()).find((r) => r.id === roleId);
    if (!role) throw new Error("This role no longer exists. Reload the page.");
    name = role.name;
    // Read every link to this role fresh, so a role that is in use is never deleted.
    const steps = await listAllRecords(TABLES.steps);
    const work = await listAllRecords(TABLES.work);
    checkRoleCanBeDeleted(role.name, roleUsage(roleId, {
      userRoleIds: users.map((u) => u.roleIds),
      stepRoleIds: steps.map((s) => fieldIds(s.fields, FIELDS.steps.roles)),
      taskRoleIds: work.map((w) => fieldIds(w.fields, FIELDS.work.assignedRoles)),
    }));
    await deleteRecords(TABLES.roles, [roleId]);
  } catch (error) {
    back({ error: error instanceof Error ? error.message : "Could not delete this role." });
  }
  revalidatePath("/", "layout");
  back({ saved: `Deleted the role ${name}.` });
}
