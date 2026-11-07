"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { canAddNote, canEditTaskContent, canManageTask, canUpdateTask, isManagedStaff } from "@/lib/access";
import { freshTaskContext, requireLocalManagement } from "@/lib/airtable/authorization";
import { updateRecord } from "@/lib/airtable/client";
import { FIELDS, TABLES } from "@/lib/airtable/ids";
import { todayPacific } from "@/lib/dates";
import { validateTaskEdit } from "@/lib/task-editing";

const W = FIELDS.work;
const MAX_NOTE_LENGTH = 2000;

// Every action re-reads the user and the task from Airtable and checks the
// permission rules on the server before writing anything. The rules use the
// task's Owner, Assigned Roles and Assigned User Type (CLAUDE.md > Task assignment).

function history(notes: string, name: string, text: string) {
  const line = `${todayPacific()} · ${name}: ${text}`;
  return notes ? `${notes.trimEnd()}\n\n${line}` : line;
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
    const { viewer, task, managementUsers } = await freshTaskContext(taskId);
    if (!canUpdateTask(viewer, task, managementUsers)) throw new Error("You do not have permission to complete this task.");
    await updateRecord(TABLES.work, taskId, {
      [W.completedDate]: todayPacific(),
      [W.completedBy]: [viewer.id],
      [W.notes]: history(task.notes, viewer.name, "Marked task as done."),
    });
  } catch (error) {
    fail(taskId, error);
  }
  done(taskId, "Marked as done.");
}

export async function reopenTask(formData: FormData) {
  const taskId = readTaskId(formData);
  try {
    const { viewer, task, managementUsers } = await freshTaskContext(taskId);
    if (!canUpdateTask(viewer, task, managementUsers)) throw new Error("You do not have permission to reopen this task.");
    await updateRecord(TABLES.work, taskId, {
      [W.completedDate]: null,
      [W.completedBy]: [],
      [W.notes]: history(task.notes, viewer.name, "Reopened task."),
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

    const { viewer, task, managementUsers } = await freshTaskContext(taskId);
    if (!canAddNote(viewer, task, [], managementUsers)) throw new Error("You can only add notes to tasks you are allowed to edit.");

    // Decided (Nov 1, Team 5): notes are appended, never overwritten, so the
    // Notes field doubles as a simple history.
    const notes = history(task.notes, viewer.name, text);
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

    const { viewer, task, managementUsers } = await freshTaskContext(taskId);
    if (!canEditTaskContent(viewer, task, managementUsers)) throw new Error("You do not have permission to change this task's link.");
    await updateRecord(TABLES.work, taskId, { [W.links]: raw || null });
  } catch (error) {
    fail(taskId, error);
  }
  done(taskId, "Link saved.");
}

export type TaskEditState = { error?: string };
export async function saveTaskDetails(_previous: TaskEditState, form: FormData): Promise<TaskEditState> {
  let taskId = "";
  try {
    requireLocalManagement();
    taskId = readTaskId(form);
    const { viewer, task, users, managementUsers } = await freshTaskContext(taskId);
    if (!canManageTask(viewer, task, managementUsers)) throw new Error("Only an Admin or a leader managing this task's Staff can edit its details.");
    const draft = validateTaskEdit({ name: String(form.get("name") || ""), dueDate: String(form.get("dueDate") || ""), category: String(form.get("category") || ""), replaceAssignments: form.get("replaceAssignments") === "on", ownerIds: form.getAll("ownerIds").map(String) });
    if (draft.replaceAssignments && draft.ownerIds.some(id => !users.some(u => u.id === id && u.active && (viewer.userType === "Admin" || isManagedStaff(viewer, u))))) throw new Error("Choose active owners from the staff you manage. Admins can choose any active user.");
    await updateRecord(TABLES.work, taskId, {
      [W.taskName]: draft.name,
      ...(draft.dueDate ? { [W.dueDateSaved]: draft.dueDate } : {}),
      ...(draft.category ? { [W.category]: draft.category } : {}),
      ...(draft.replaceAssignments ? { [W.owner]: draft.ownerIds, [W.assignedRoles]: [], [W.assignedUserType]: [] } : {}),
      [W.notes]: history(task.notes, viewer.name, `Updated task details${draft.replaceAssignments ? " and replaced its assignments" : ""}.`),
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not update this task." };
  }
  revalidatePath("/", "layout");
  redirect(`/tasks/${taskId}?saved=${encodeURIComponent("Task details saved. The project template was kept.")}`);
}
