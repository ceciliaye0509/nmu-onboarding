// Admin user management (CLAUDE.md > Users and permissions: "Manage users,
// roles ..." and "Deactivate users" are Admin only). Decided Nov 11, Carmen.
// Rules only; no Airtable calls here, so npm test can check them.
//
// - Users are never deleted from the app, only set to Inactive (their tasks and
//   history stay). Direct Airtable access remains the failsafe.
// - Email may be left empty for someone who never signs in but is assigned
//   tasks (Dec 5, Cecilia Ye). When given, it must look like an email and must
//   not belong to another user, because Google sign-in finds the person by
//   email and refuses an email used twice.
// - Protection: an Admin cannot deactivate themselves or change their own user
//   type, and no change may leave the app without an active Admin who has an
//   email (an Admin without one cannot sign in). An Admin cannot remove their
//   own email.

export const USER_TYPES = ["Admin", "Staff", "Leadership"] as const;
export const USER_STATUSES = ["Active", "Inactive"] as const;

export type UserInput = {
  firstName: string;
  lastName: string;
  email: string;
  userType: string;
  roleIds: string[];
  status: string;
};

export type ExistingUser = { id: string; email: string; userType: string; active: boolean };

export function normalizeUserEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Cleans the form values and returns them, or throws a message the Admin can act on. */
export function validateUserInput(
  input: UserInput,
  context: { users: ExistingUser[]; roleIds: string[]; editingId?: string },
): UserInput {
  const firstName = input.firstName.trim().slice(0, 100);
  const lastName = input.lastName.trim().slice(0, 100);
  const email = normalizeUserEmail(input.email);
  if (!firstName) throw new Error("Enter a first name.");
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) throw new Error("Enter a valid email address, or leave it empty for someone who does not sign in.");
  const taken = Boolean(email) && context.users.some((u) => u.id !== context.editingId && normalizeUserEmail(u.email) === email);
  if (taken) throw new Error("Another user already has this email address. Each person needs their own.");
  if (!(USER_TYPES as readonly string[]).includes(input.userType)) throw new Error("Choose a user type: Admin, Staff or Leadership.");
  if (!(USER_STATUSES as readonly string[]).includes(input.status)) throw new Error("Choose Active or Inactive.");
  const roleIds = [...new Set(input.roleIds)];
  if (roleIds.some((id) => !context.roleIds.includes(id))) throw new Error("One of the chosen roles no longer exists. Reload the page.");
  return { firstName, lastName, email, userType: input.userType, roleIds, status: input.status };
}

/**
 * Throws if saving `change` for `targetId` (or a new user when targetId is "")
 * would break the Admin protection rules. `users` must be read fresh from Airtable.
 */
export function checkAdminProtection(
  viewerId: string,
  users: ExistingUser[],
  targetId: string,
  change: { userType: string; status: string; email?: string },
): void {
  const target = users.find((u) => u.id === targetId);
  if (target && target.id === viewerId) {
    if (change.status !== "Active") throw new Error("You cannot deactivate yourself. Ask another Admin to do it.");
    if (change.userType !== target.userType) throw new Error("You cannot change your own user type. Ask another Admin to do it.");
    if (change.email !== undefined && !change.email.trim()) throw new Error("You cannot remove your own email: you sign in with it.");
  }
  const after = users.map((u) => (u.id === targetId ? { ...u, userType: change.userType, active: change.status === "Active", email: change.email ?? u.email } : u));
  if (!targetId) after.push({ id: "", email: change.email ?? "", userType: change.userType, active: change.status === "Active" });
  if (!after.some((u) => u.active && u.userType === "Admin" && u.email.trim())) {
    throw new Error("This would leave the app without an active Admin. Make someone else an Admin first.");
  }
}
