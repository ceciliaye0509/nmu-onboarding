"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getViewerId } from "@/lib/access";
import { fieldString, getRecord } from "@/lib/airtable/client";
import { creationBlockedReason, generateProject } from "@/lib/airtable/generate-project";
import { FIELDS, TABLES } from "@/lib/airtable/ids";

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
  const siteId = String(formData.get("siteId") || "");
  const templateId = String(formData.get("templateId") || "");
  const startDate = String(formData.get("startDate") || "");

  let message = "";
  try {
    const blocked = creationBlockedReason();
    if (blocked) throw new Error(blocked);
    await requireAdmin();
    if (!RECORD_ID.test(siteId) || !RECORD_ID.test(templateId) || !startDate) {
      throw new Error("Choose a site, a profile and a Day 1 date.");
    }

    const result = await generateProject({ siteId, templateId, startDate });
    message = result.sessionCreated
      ? `Created a new project with ${result.tasksCreated} tasks.`
      : result.tasksCreated > 0
        ? `This project already existed. Added the ${result.tasksCreated} missing task(s); ${result.alreadyPresent} were already there.`
        : `This project already exists with all ${result.alreadyPresent} tasks. Nothing new was created.`;
  } catch (error) {
    back({ error: error instanceof Error ? error.message : "Something went wrong." });
  }

  revalidatePath("/", "layout");
  back({ saved: message });
}
