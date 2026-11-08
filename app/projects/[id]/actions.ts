"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canCreateTaskForOwner } from "@/lib/access";
import { freshViewerAndUsers, requireLocalManagement } from "@/lib/airtable/authorization";
import { createRecords, deleteRecords, fieldIds, fieldString, getRecord, listAllRecords, updateRecord } from "@/lib/airtable/client";
import { loadSites, resolveSite } from "@/lib/airtable/sites";
import { findExactSite, parseLocation } from "@/lib/site-location";
import { findSameProject } from "@/lib/task-generation";
import { FIELDS, TABLES } from "@/lib/airtable/ids";
import { todayPacific } from "@/lib/dates";
import { dropExistingNames, validateExtraTask, validateExtraTasks } from "@/lib/project-tasks";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { stageTemplateSteps, validateTemplate } from "@/lib/templates/rules";
import { tasksToTemplateSteps, templateRoleIds } from "@/lib/templates/from-project";
import { confirmationMatches, sharedTaskCount } from "@/lib/project-deletion";

export type AddTaskState = { error?: string };

export async function addProjectTask(_previous: AddTaskState, form: FormData): Promise<AddTaskState> {
  const projectId = String(form.get("projectId") || "");
  try {
    requireLocalManagement();
    if (!/^rec[A-Za-z0-9]{14}$/.test(projectId)) throw new Error("Choose a valid project first.");
    const { viewer, users } = await freshViewerAndUsers();
    await getRecord(TABLES.session, projectId);
    const draft = validateExtraTask({
      name: String(form.get("name") || ""), dueDate: String(form.get("dueDate") || ""),
      category: String(form.get("category") || ""), note: String(form.get("note") || ""),
      ownerId: String(form.get("ownerId") || ""),
    });
    const owner = users.find(u => u.id === draft.ownerId && u.active);
    if (!owner) throw new Error("The selected owner is no longer active. Reload before adding the task.");
    const work = viewer.userType === "Staff" ? await listAllRecords(TABLES.work) : [];
    const tasks = work.map(r => ({ projectId: fieldIds(r.fields, FIELDS.work.session)[0] || "", ownerIds: fieldIds(r.fields, FIELDS.work.owner), assignedRoleIds: fieldIds(r.fields, FIELDS.work.assignedRoles), assignedUserTypes: fieldIds(r.fields, FIELDS.work.assignedUserType) }));
    if (!canCreateTaskForOwner(viewer, owner, projectId, tasks)) throw new Error(viewer.userType === "Leadership" ? "You can only create tasks for active Staff on your current managed list. Reload to update the owner choices." : "You can only add tasks for owners within your permitted scope.");
    await createRecords(TABLES.work, [{
      [FIELDS.work.session]: [projectId], [FIELDS.work.taskName]: draft.name,
      [FIELDS.work.owner]: [draft.ownerId], [FIELDS.work.category]: draft.category,
      ...(draft.dueDate ? { [FIELDS.work.dueDateSaved]: draft.dueDate } : {}),
      [FIELDS.work.notes]: `${todayPacific()} · ${viewer.name}: Task created.${draft.note ? `\n${draft.note}` : ""}`,
    }]);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add this task." };
  }
  revalidatePath("/", "layout");
  redirect(`/projects/${projectId}?saved=task-added`);
}

export type DeleteProjectState = { error?: string };

/** Admin only, local development only. Permanently deletes a project and all of its tasks. */
export async function deleteProject(_previous: DeleteProjectState, form: FormData): Promise<DeleteProjectState> {
  try {
    requireLocalManagement();
    const projectId = String(form.get("projectId") || "");
    if (!/^rec[A-Za-z0-9]{14}$/.test(projectId)) throw new Error("Choose a valid project first.");
    const { viewer } = await freshViewerAndUsers();
    if (viewer.userType !== "Admin") throw new Error("Only an Admin can delete a project.");
    const session = await getRecord(TABLES.session, projectId);
    const name = fieldString(session.fields, FIELDS.session.name);
    if (!confirmationMatches(name, String(form.get("confirmation") || ""))) throw new Error("The name you typed does not match this project. Nothing was deleted.");
    const tasks = (await listAllRecords(TABLES.work)).filter(r => fieldIds(r.fields, FIELDS.work.session).includes(projectId));
    if (sharedTaskCount(projectId, tasks.map(r => fieldIds(r.fields, FIELDS.work.session))) > 0) throw new Error("Some tasks are linked to more than one project. An Admin needs to check Airtable first. Nothing was deleted.");
    // Tasks first, then the project, so an interrupted delete can simply be repeated.
    await deleteRecords(TABLES.work, tasks.map(r => r.id));
    await deleteRecords(TABLES.session, [projectId]);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not delete this project." };
  }
  revalidatePath("/", "layout");
  redirect("/projects?deleted=1");
}

export type EditLocationState = { error?: string };

/** Admin only, local development only. Points a project at a different Site (existing or new). */
export async function updateProjectLocation(_previous: EditLocationState, form: FormData): Promise<EditLocationState> {
  const projectId = String(form.get("projectId") || "");
  try {
    requireLocalManagement();
    if (!/^rec[A-Za-z0-9]{14}$/.test(projectId)) throw new Error("Choose a valid project first.");
    const { viewer } = await freshViewerAndUsers();
    if (viewer.userType !== "Admin") throw new Error("Only an Admin can change a project's location.");
    const loc = { city: String(form.get("city") || ""), state: String(form.get("state") || ""), venue: String(form.get("venue") || "") };
    const parsed = parseLocation(loc);
    if (!parsed.ok) throw new Error(parsed.error);

    const session = await getRecord(TABLES.session, projectId);
    const currentSiteIds = fieldIds(session.fields, FIELDS.session.site);
    // A project that matches an existing site could now duplicate another project. Check before creating anything.
    const existing = findExactSite(await loadSites(), parsed.value);
    if (existing) {
      if (currentSiteIds.length === 1 && currentSiteIds[0] === existing.id) throw new Error("This project already has that location. Nothing was changed.");
      const sessions = (await listAllRecords(TABLES.session)).filter(r => r.id !== projectId).map(r => ({
        id: r.id, startDate: fieldString(r.fields, FIELDS.session.startDate),
        siteIds: fieldIds(r.fields, FIELDS.session.site), templateIds: fieldIds(r.fields, FIELDS.session.template),
      }));
      const clash = findSameProject(sessions, { siteId: existing.id, templateId: fieldIds(session.fields, FIELDS.session.template)[0] || "", startDate: fieldString(session.fields, FIELDS.session.startDate) });
      if (clash.length > 0) throw new Error("Another project already has that location, profile and Day 1. Nothing was changed.");
    }
    const { siteId } = await resolveSite(loc, form.get("confirmNew") === "on");
    await updateRecord(TABLES.session, projectId, { [FIELDS.session.site]: [siteId] });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not change the location." };
  }
  revalidatePath("/", "layout");
  redirect(`/projects/${projectId}?saved=location`);
}

export type SaveTemplateState = { error?: string };

/**
 * Admin only, local development only. Saves a project's current tasks as a new
 * Active template. The project itself is not changed. Tasks with no due date
 * are left out. Dependencies are not copied.
 */
export async function saveProjectAsTemplate(_previous: SaveTemplateState, form: FormData): Promise<SaveTemplateState> {
  const projectId = String(form.get("projectId") || "");
  let templateId = "";
  let skipped = 0;
  try {
    requireLocalManagement();
    if (!/^rec[A-Za-z0-9]{14}$/.test(projectId)) throw new Error("Choose a valid project first.");
    const { viewer } = await freshViewerAndUsers();
    if (viewer.userType !== "Admin") throw new Error("Only an Admin can save a template.");
    const name = String(form.get("name") || "").trim();
    if (!name) throw new Error("Give the template a name.");
    const data = await loadAppData();
    const project = data.projects.find(p => p.id === projectId);
    if (!project) throw new Error("This project was not found.");
    const templates = await listAllRecords(TABLES.templates);
    if (templates.some(t => fieldString(t.fields, FIELDS.templates.name).trim().toLowerCase() === name.toLowerCase())) throw new Error("That template name is already in use. Choose another name.");
    const { steps, skipped: left } = tasksToTemplateSteps(data.tasks.filter(t => t.projectId === projectId).map(t => ({
      name: t.name, description: t.longDescription, dueDate: t.dueDate, roleIds: templateRoleIds(t, data.users), category: t.category,
    })), project.startDate);
    if (steps.length === 0) throw new Error("This project has no tasks with a due date to save.");
    skipped = left.length;
    const roles = await listAllRecords(TABLES.roles);
    const draft = validateTemplate({ name, status: "Active", steps }, new Set(roles.map(r => r.id)), new Set());
    const stepIds = await stageTemplateSteps(draft, [], {
      name: FIELDS.steps.shortDescription, description: FIELDS.steps.longDescription,
      days: FIELDS.steps.days, roles: FIELDS.steps.roles, category: FIELDS.steps.category,
      dependencies: FIELDS.steps.dependancies,
    }, { create: values => createRecords(TABLES.steps, values), update: async () => {} });
    const [created] = await createRecords(TABLES.templates, [{
      [FIELDS.templates.name]: draft.name, [FIELDS.templates.status]: "Active", [FIELDS.templates.steps]: stepIds,
    }]);
    templateId = created.id;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save this template." };
  }
  revalidatePath("/", "layout");
  redirect(`/projects/${projectId}?saved=template&skipped=${skipped}&tpl=${templateId}`);
}

/** Adds several template steps to a project at once, all with one owner. Same permission checks as one task. */
export async function addProjectTasks(_previous: AddTaskState, form: FormData): Promise<AddTaskState> {
  const projectId = String(form.get("projectId") || "");
  let added = 0, skipped = 0;
  try {
    requireLocalManagement();
    if (!/^rec[A-Za-z0-9]{14}$/.test(projectId)) throw new Error("Choose a valid project first.");
    const { viewer, users } = await freshViewerAndUsers();
    await getRecord(TABLES.session, projectId);
    let raw: unknown;
    try { raw = JSON.parse(String(form.get("tasks") || "[]")); } catch { throw new Error("Could not read the chosen steps. Reload and try again."); }
    const drafts = validateExtraTasks(raw as { name: string; dueDate: string; category: string }[], String(form.get("ownerId") || ""));
    const owner = users.find(u => u.id === drafts[0].ownerId && u.active);
    if (!owner) throw new Error("The selected owner is no longer active. Reload before adding tasks.");
    const work = viewer.userType === "Staff" ? await listAllRecords(TABLES.work) : [];
    const tasks = work.map(r => ({ projectId: fieldIds(r.fields, FIELDS.work.session)[0] || "", ownerIds: fieldIds(r.fields, FIELDS.work.owner), assignedRoleIds: fieldIds(r.fields, FIELDS.work.assignedRoles), assignedUserTypes: fieldIds(r.fields, FIELDS.work.assignedUserType) }));
    if (!canCreateTaskForOwner(viewer, owner, projectId, tasks)) throw new Error(viewer.userType === "Leadership" ? "You can only create tasks for active Staff on your current managed list. Reload to update the owner choices." : "You can only add tasks for owners within your permitted scope.");
    const existing = (await loadAppData()).tasks.filter(t => t.projectId === projectId).map(t => t.name);
    const result = dropExistingNames(drafts, existing);
    skipped = result.skipped;
    if (result.toAdd.length === 0) throw new Error("Every chosen step is already a task in this project. Nothing was added.");
    const created = await createRecords(TABLES.work, result.toAdd.map(draft => ({
      [FIELDS.work.session]: [projectId], [FIELDS.work.taskName]: draft.name,
      [FIELDS.work.owner]: [draft.ownerId], [FIELDS.work.category]: draft.category,
      ...(draft.dueDate ? { [FIELDS.work.dueDateSaved]: draft.dueDate } : {}),
      [FIELDS.work.notes]: `${todayPacific()} · ${viewer.name}: Task created.`,
    })));
    added = created.length;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add these tasks." };
  }
  revalidatePath("/", "layout");
  redirect(`/projects/${projectId}?saved=tasks-added&added=${added}&skipped=${skipped}`);
}
