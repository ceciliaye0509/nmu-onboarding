export type TeamMember = { id: string; managedByIds: string[] };

export function teamRevision(staff: TeamMember[], leaderId: string): string {
  return JSON.stringify(staff.filter(s => s.managedByIds.includes(leaderId)).map(s => s.id).sort());
}

/** Change one leader's membership without removing other managers or touching tasks. */
export function teamChanges(staff: TeamMember[], leaderId: string, selectedIds: string[]) {
  const selected = new Set(selectedIds);
  if (selectedIds.some(id => !staff.some(s => s.id === id))) throw new Error("The staff list changed. Reload before saving.");
  return staff.flatMap(s => {
    const included = s.managedByIds.includes(leaderId);
    if (included === selected.has(s.id)) return [];
    return [{ id: s.id, managedByIds: selected.has(s.id)
      ? [...s.managedByIds, leaderId]
      : s.managedByIds.filter(id => id !== leaderId) }];
  });
}

/** Revision token for one staff member's list of managers. */
export function managersRevision(managedByIds: string[]): string {
  return JSON.stringify([...managedByIds].sort());
}

/**
 * New Managed By value for one staff member when an Admin picks their leaders.
 * Only Leadership ids are changed; any other id already in the field is kept.
 */
export function managersAfterEdit(current: string[], leaderIds: string[], selected: string[]): string[] {
  const leaders = new Set(leaderIds);
  if (selected.some(id => !leaders.has(id))) throw new Error("The leader list changed. Reload before saving.");
  return [...current.filter(id => !leaders.has(id)), ...new Set(selected)];
}

export type MatrixStaff = { id: string; managedByIds: string[] };

/** One revision for the whole grid, so a stale page cannot overwrite someone else's change. */
export function matrixRevision(staff: MatrixStaff[]): string {
  return JSON.stringify(staff.map(s => [s.id, managersRevision(s.managedByIds)]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))));
}

/**
 * Admin grid: `pairs` are the ticked "staffId|leaderId" cells.
 * Returns only the staff whose leader list actually changes. Other managers are kept.
 */
export function matrixChanges(staff: MatrixStaff[], leaderIds: string[], pairs: string[]): { id: string; managedByIds: string[] }[] {
  const staffIds = new Set(staff.map(s => s.id));
  const leaders = new Set(leaderIds);
  const ticked = new Map<string, string[]>();
  for (const pair of pairs) {
    const [s, l] = pair.split("|");
    if (!staffIds.has(s) || !leaders.has(l)) throw new Error("The team list changed. Reload before saving.");
    ticked.set(s, [...(ticked.get(s) ?? []), l]);
  }
  return staff.flatMap(s => {
    const next = managersAfterEdit(s.managedByIds, leaderIds, ticked.get(s.id) ?? []);
    const same = next.length === s.managedByIds.length && next.every(id => s.managedByIds.includes(id));
    return same ? [] : [{ id: s.id, managedByIds: next }];
  });
}
