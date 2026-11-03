"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { canAddNote, canUpdateTask, getViewerId } from "@/lib/access";
import { fieldIds, fieldString, getRecord, updateRecord } from "@/lib/airtable/client";
import { FIELDS, TABLES } from "@/lib/airtable/ids";
import { loadAppData, toUserType, type AppUser } from "@/lib/airtable/load-app-data";
import { todayPacific } from "@/lib/dates";

const W = FIELDS.work;
const MAX_NOTE_LENGTH = 2000;

// Every action re-reads the user and the task from Airtable and checks the
// permission rules on the server before writing anything. The rules use the
// task's Owner, Assigned Roles and Assigned User Type (CLAUDE.md > Task assignment).

async function loadContext(taskId: string) {
  const viewerId = await getViewerId();
  if (!viewerId) throw new Error("Choose a user from the “Viewing as” menu first.");

  const userRecord = await getRecord(TABLES.users, viewerId);
  const viewer: AppUser = {
    id: userRecord.id,
    name: `${fieldString(userRecord.fields, FIELDS.users.firstName)} ${fieldString(userRecord.fields, FIELDS.users.lastName)}`.trim(),
    email: fieldString(userRecord.fields, FIELDS.users.email),
    userType: toUserType(fieldString(userRecord.fields, FIELDS.users.rights)),
    roleIds: fieldIds(userRecord.fields, FIELDS.users.roles),
    active: fieldString(userRecord.fields, FIELDS.users.status) === "Active",
  };
  if (!viewer.active) throw new Error("This user is not active.");

  const work = await getRecord(TABLES.work, taskId);
  const task = {
    ownerIds: fieldIds(work.fields, W.owner),
    assignedRoleIds: fieldIds(work.fields, W.assignedRoles),
    assignedUserTypes: fieldIds(work.fields, W.assignedUserType),
    projectId: fieldIds(work.fields, W.session)[0] || "",
    notes: fieldString(work.fields, W.notes),
  };
  return { viewer, task };
}

function done(taskId: string, message: string): never {
  revalidatePath("/", "layout");
  redirect(`/tasks/${taskId}?saved=${encodeURIComponent(message)}`);
}

function fail(taskId: string, error: unknown): never {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  redirect(`/tasks/${taskId}?error=${encodeURIComponent(message)}`);
}

function readTaskId(formData: FormData): string {
  const taskId = String(formData.get("taskId") || "");
  if (!/^rec[A-Za-z0-9]{14}$/.test(taskId)) throw new Error("Invalid task.");
  return taskId;
}

export async function markDone(formData: FormData) {
  const taskId = readTaskId(formData);
  try {
    const { viewer, task } = await loadContext(taskId);
    if (!canUpdateTask(viewer, task)) throw new Error("Only people this task is assigned to, or an admin, can do this.");
    await updateRecord(TABLES.work, taskId, {
      [W.completedDate]: todayPacific(),
      [W.completedBy]: [viewer.id],
    });
  } catch (error) {
    fail(taskId, error);
  }
  done(taskId, "Marked as done.");
}

export async function reopenTask(formData: FormData) {
  const taskId = readTaskId(formData);
  try {
    const { viewer, task } = await loadContext(taskId);
    if (!canUpdateTask(viewer, task)) throw new Error("Only people this task is assigned to, or an admin, can do this.");
    await updateRecord(TABLES.work, taskId, {
      [W.completedDate]: null,
      [W.completedBy]: [],
    });
  } catch (error) {
    fail(taskId, error);
  }
  done(taskId, "Task reopened.");
}

export async function addNote(formData: FormData) {
  const taskId = readTaskId(formData);
  try {
    const text = String(formData.get("note") || "").trim();
    if (!text) throw new Error("The note is empty.");
    if (text.length > MAX_NOTE_LENGTH) {
      throw new Error(`Notes can be at most ${MAX_NOTE_LENGTH} characters.`);
    }

    const { viewer, task } = await loadContext(taskId);
    let allowed = canAddNote(viewer, task, []);
    if (!allowed && viewer.userType === "Staff") {
      // Staff may add notes in projects they work on, so check their other tasks.
      const data = await loadAppData();
      allowed = canAddNote(viewer, task, data.tasks);
    }
    if (!allowed) throw new Error("You can only add notes in projects you work on.");

    // Decided (Nov 1, Team 5): notes are appended, never overwritten, so the
    // Notes field doubles as a simple history.
    const line = `${todayPacific()} · ${viewer.name}: ${text}`;
    const notes = task.notes ? `${task.notes.trimEnd()}\n\n${line}` : line;
    await updateRecord(TABLES.work, taskId, { [W.notes]: notes });
  } catch (error) {
    fail(taskId, error);
  }
  done(taskId, "Note added.");
}

export async function saveLink(formData: FormData) {
  const taskId = readTaskId(formData);
  try {
    const raw = String(formData.get("link") || "").trim();
    if (raw) {
      let parsed: URL;
      try {
        parsed = new URL(raw);
      } catch {
        throw new Error("That is not a valid link. It should start with https://");
      }
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        throw new Error("Links must start with https:// or http://");
      }
    }

    const { viewer, task } = await loadContext(taskId);
    if (!canUpdateTask(viewer, task)) throw new Error("Only people this task is assigned to, or an admin, can do this.");
    await updateRecord(TABLES.work, taskId, { [W.links]: raw || null });
  } catch (error) {
    fail(taskId, error);
  }
  done(taskId, "Link saved.");
}
