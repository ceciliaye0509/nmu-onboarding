"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getViewerId } from "@/lib/access";
import { deleteRecords, fieldIds, fieldString, getRecord, listAllRecords, listRecordsByName } from "@/lib/airtable/client";
import { creationBlockedReason, generateProject } from "@/lib/airtable/generate-project";
import { FIELDS, TABLES } from "@/lib/airtable/ids";
import { resolveSite } from "@/lib/airtable/sites";
import { parseFilterDate } from "@/lib/task-filters";
import { plural } from "@/lib/plural";
import { scheduleCalendarSync } from "@/lib/google/sync-calendars";

const RECORD_ID = /^rec[A-Za-z0-9]{14}$/;

/**
 * Re-reads the current user from Airtable and checks they are an active Admin.
 * Hiding the form is not enough; this runs on the server for every submit.
 */
async function requireAdmin(): Promise<void> {
  const viewerId = await getViewerId();
  if (!RECORD_ID.test(viewerId)) {
    throw new Error("Choose who you are from the “Viewing as” menu first.");
  }
  const user = await getRecord(TABLES.users, viewerId);
  if (fieldString(user.fields, FIELDS.users.status) !== "Active") {
    throw new Error("This user is not active.");
  }
  if (fieldString(user.fields, FIELDS.users.rights) !== "Admin") {
    throw new Error("Only Admins can create projects.");
  }
}

function back(params: Record<string, string>): never {
  redirect(`/projects/new?${new URLSearchParams(params)}`);
}

export async function createProject(formData: FormData) {
  const city = String(formData.get("city") || "");
  const state = String(formData.get("state") || "");
  const venue = String(formData.get("venue") || "");
  const confirmNew = formData.get("confirmNew") === "on";
  const profileChoice = String(formData.get("templateId") || "");
  const templateId = profileChoice === "none" ? "" : profileChoice;
  // Only used when "Choose which steps" was ticked; otherwise every step is used.
  const stepIds = formData.get("customSteps") === "on" && templateId ? formData.getAll("stepIds").map(String) : undefined;
  const startText = String(formData.get("startDate") || "");
  const startDate = parseFilterDate(startText);

  let message = "";
  let existingId = "";
  let createdId = "";
  try {
    const blocked = creationBlockedReason();
    if (blocked) throw new Error(blocked);
    await requireAdmin();
    if ((templateId && !RECORD_ID.test(templateId)) || !profileChoice || !startDate) {
      throw new Error("Choose a task template (or “No template”) and pick Day 1.");
    }
    if (stepIds && stepIds.some((id) => !RECORD_ID.test(id))) throw new Error("A chosen step is not valid. Reload the page and try again.");

    const { siteId, created } = await resolveSite({ city, state, venue }, confirmNew);
    const result = await generateProject({ siteId, templateId, startDate, ...(stepIds ? { stepIds } : {}) });
    message = result.sessionCreated
      ? `Created a new project with ${result.tasksCreated} tasks.${created ? " A new site was added." : ""}`
      : "This project already exists. Its tasks were kept. Nothing new was created.";
    if (result.sessionCreated) createdId = result.sessionId;
    else existingId = result.sessionId;
  } catch (error) {
    // Keep what was typed so the person only fixes the problem.
    back({
      error: error instanceof Error ? error.message : "Something went wrong.",
      city, state, venue, templateId: profileChoice, startDate: startText,
    });
  }

  scheduleCalendarSync(); // Google Calendar follows the change
  revalidatePath("/", "layout");
  back({ saved: message, ...(existingId ? { existing: existingId } : {}), ...(createdId ? { created: createdId } : {}) });
}

/**
 * Admin only, local development only. Deletes a Site that nothing uses.
 * Refuses if any project still points at it or it has instructors linked.
 * Its Region record is left alone.
 */
export async function deleteSite(siteId: string): Promise<{ error?: string }> {
  try {
    const blocked = creationBlockedReason();
    if (blocked) throw new Error(blocked);
    await requireAdmin();
    if (!RECORD_ID.test(siteId)) throw new Error("Choose a valid site.");
    const sessions = await listAllRecords(TABLES.session);
    const used = sessions.filter((r) => fieldIds(r.fields, FIELDS.session.site).includes(siteId)).length;
    if (used > 0) throw new Error(`${plural(used, "project")} still ${used === 1 ? "uses" : "use"} this site. Delete or move them first. Nothing was deleted.`);
    // The Site's Instructors link has no field ID in ids.ts yet, so read it by name.
    const site = (await listRecordsByName(TABLES.site)).find((r) => r.id === siteId);
    if (!site) throw new Error("That site no longer exists. Reload the page.");
    const instructors = site.fields["Instructors"];
    if (Array.isArray(instructors) && instructors.length > 0) throw new Error("This site has instructors linked to it, so it was not deleted.");
    await deleteRecords(TABLES.site, [siteId]);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not delete this site." };
  }
  revalidatePath("/", "layout");
  return {};
}
