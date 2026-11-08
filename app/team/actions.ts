"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { freshViewerAndUsers, requireLocalManagement } from "@/lib/airtable/authorization";
import { updateRecords } from "@/lib/airtable/client";
import { FIELDS, TABLES } from "@/lib/airtable/ids";
import { matrixChanges, matrixRevision, teamChanges, teamRevision } from "@/lib/team-management";

export type TeamState = { error?: string };
export async function saveTeam(_previous: TeamState, form: FormData): Promise<TeamState> {
  const leaderId = String(form.get("leaderId") || "");
  try {
    requireLocalManagement();
    const { viewer, users } = await freshViewerAndUsers();
    if (viewer.userType !== "Admin" && !(viewer.userType === "Leadership" && viewer.id === leaderId)) throw new Error("You can only manage your own staff list. Admins can manage every list.");
    if (!users.some(u => u.id === leaderId && u.active && u.userType === "Leadership")) throw new Error("Choose an active Leadership user.");
    const staff = users.filter(u => u.userType === "Staff");
    if (teamRevision(staff, leaderId) !== String(form.get("revision") || "")) throw new Error("This team changed while you were editing. Reload before saving.");
    const changes = teamChanges(staff, leaderId, form.getAll("staffId").map(String));
    await updateRecords(TABLES.users, changes.map(c => ({ id: c.id, fields: { [FIELDS.users.managedBy]: c.managedByIds } })));
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save this team." };
  }
  revalidatePath("/", "layout");
  redirect(`/team?leaderId=${leaderId}&saved=1`);
}

/** Admin only: saves the whole Staff x Leader grid at once. Other managers in the field are kept. */
export async function saveTeamGrid(_previous: TeamState, form: FormData): Promise<TeamState> {
  try {
    requireLocalManagement();
    const { viewer, users } = await freshViewerAndUsers();
    if (viewer.userType !== "Admin") throw new Error("Only Admins can change every team at once.");
    const staff = users.filter(u => u.userType === "Staff");
    if (matrixRevision(staff) !== String(form.get("revision") || "")) throw new Error("The teams changed while you were editing. Reload before saving.");
    const leaderIds = users.filter(u => u.active && u.userType === "Leadership").map(u => u.id);
    const changes = matrixChanges(staff, leaderIds, form.getAll("cell").map(String));
    if (changes.length === 0) throw new Error("Nothing was changed.");
    await updateRecords(TABLES.users, changes.map(c => ({ id: c.id, fields: { [FIELDS.users.managedBy]: c.managedByIds } })));
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
  revalidatePath("/", "layout");
  redirect("/team?saved=1");
}
