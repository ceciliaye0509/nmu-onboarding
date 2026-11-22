"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { freshViewerAndUsers, requireLocalManagement } from "@/lib/airtable/authorization";
import { updateRecords } from "@/lib/airtable/client";
import { FIELDS, TABLES } from "@/lib/airtable/ids";
import { teamChanges, teamRevision } from "@/lib/team-management";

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
