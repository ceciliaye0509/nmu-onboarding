// TEMPORARY until Google sign-in (PR #15 removes the "Viewing as" menu).
//
// For the instructor demo (week of Nov 11, Carmen) the "Viewing as" menu lists
// the 7 roles instead of people. Picking a role signs you in as one real user
// who holds that role, so what you see and may do follows that user's
// user type, exactly as it will after sign-in. Pure: no Airtable here.

export type RoleRecord = { id: string; name: string };
export type RoleUser = { id: string; name: string; userType: string; roleIds: string[]; active: boolean };
export type RoleOption = { roleId: string; roleName: string; userId: string; userName: string; userType: string };

/** Menu order: Admin roles, then Leadership, then Staff (CLAUDE.md role → user type mapping). */
export const ROLE_ORDER = [
  "Program Manager",
  "Program Assistant",
  "Executive Director",
  "Operations Director",
  "Marketing Director",
  "Grant Writer",
  "Board Member",
];

// ASSUMPTION (Nov 11, Carmen): when several active users hold a role, the demo
// uses this person. Roles not listed here use the first active user by name.
export const ROLE_STAND_INS: Record<string, string> = {
  "Program Manager": "Willy Bowker",
  "Executive Director": "Taylor Brooks",
  "Grant Writer": "Jane Smith",
};

/** One menu entry per role. userId is "" when no active user holds the role. */
export function roleViewOptions(roles: RoleRecord[], users: RoleUser[]): RoleOption[] {
  const rank = (name: string) => {
    const i = ROLE_ORDER.indexOf(name);
    return i === -1 ? ROLE_ORDER.length : i;
  };
  const sorted = [...roles].sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
  return sorted.map((role) => {
    const holders = users
      .filter((u) => u.active && u.roleIds.includes(role.id))
      .sort((a, b) => a.name.localeCompare(b.name));
    const user = holders.find((u) => u.name === ROLE_STAND_INS[role.name]) ?? holders[0];
    return {
      roleId: role.id,
      roleName: role.name,
      userId: user?.id ?? "",
      userName: user?.name ?? "",
      userType: user?.userType ?? "",
    };
  });
}
