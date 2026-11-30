// Admin role management on the Users page (Nov 11, Carmen). Roles live in the
// Airtable Roles table and say who a task is for; they are not user types.
// Rules only; no Airtable calls here, so npm test can check them.
//
// - Admins can add a role, rename it, and delete it only when nothing uses it.
// - A renamed role keeps its Airtable record, so people (Users → Roles),
//   template steps (Steps → Roles) and tasks (Work → Assigned Roles) that link
//   to it simply show the new name.

import { plural } from "./plural.ts";

export type RoleUsage = { users: number; steps: number; tasks: number };

/** Cleans a role name, or throws a message the Admin can act on. */
export function validateRoleName(name: string, roles: { id: string; name: string }[], editingId = ""): string {
  const clean = name.trim().replace(/\s+/g, " ").slice(0, 100);
  if (!clean) throw new Error("Enter a role name.");
  const taken = roles.some((r) => r.id !== editingId && r.name.trim().toLowerCase() === clean.toLowerCase());
  if (taken) throw new Error(`There is already a role called "${clean}".`);
  return clean;
}

/** How many people, template steps and tasks link to a role. */
export function roleUsage(
  roleId: string,
  data: { userRoleIds: string[][]; stepRoleIds: string[][]; taskRoleIds: string[][] },
): RoleUsage {
  const count = (lists: string[][]) => lists.filter((ids) => ids.includes(roleId)).length;
  return { users: count(data.userRoleIds), steps: count(data.stepRoleIds), tasks: count(data.taskRoleIds) };
}

/** Throws if the role is still used anywhere. */
export function checkRoleCanBeDeleted(roleName: string, usage: RoleUsage): void {
  const parts = [
    usage.users && plural(usage.users, "user"),
    usage.steps && plural(usage.steps, "template step"),
    usage.tasks && plural(usage.tasks, "task"),
  ].filter(Boolean);
  if (parts.length) {
    throw new Error(`"${roleName}" cannot be deleted because ${parts.join(", ")} still ${usage.users + usage.steps + usage.tasks === 1 ? "uses" : "use"} it. Remove it from them first, or rename it instead.`);
  }
}
