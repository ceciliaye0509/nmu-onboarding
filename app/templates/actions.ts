"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewerId } from "@/lib/access";
import { hasSignInCredentials } from "@/lib/auth-options";
import { createRecords, deleteRecords, fieldIds, fieldString, getRecord, listAllRecords, updateRecord, updateRecords } from "@/lib/airtable/client";
import { FIELDS, TABLES } from "@/lib/airtable/ids";
import { readSteps, revisionOf } from "@/lib/templates/data";
import { stageTemplateSteps, templateDeletionBlockedReason, validateTemplate } from "@/lib/templates/rules";
export type TemplateSaveState = { error?: string };
export async function saveTemplate(_previous: TemplateSaveState, form: FormData): Promise<TemplateSaveState> {
  let resultId = "";
  try {
    if (!hasSignInCredentials()) throw new Error("Sign-in is not set up on this server, so template saving is turned off.");
    const viewerId = await getViewerId();
    if (!/^rec[A-Za-z0-9]{14}$/.test(viewerId)) throw new Error("Your account does not have access. Please sign in again.");
    const viewer = await getRecord(TABLES.users, viewerId);
    if (fieldString(viewer.fields, FIELDS.users.status) !== "Active" || fieldString(viewer.fields, FIELDS.users.rights) !== "Admin") throw new Error("Only active Admins can save templates.");
    const id = String(form.get("id") || "");
    if (id && !/^rec[A-Za-z0-9]{14}$/.test(id)) throw new Error("Invalid template.");
    const roles = await listAllRecords(TABLES.roles);
    const steps = await listAllRecords(TABLES.steps);
    const templates = await listAllRecords(TABLES.templates);
    const draft = validateTemplate(JSON.parse(String(form.get("draft") || "null")), new Set(roles.map(r => r.id)), new Set(steps.map(r => r.id)));
    if (templates.some(t => t.id !== id && fieldString(t.fields, FIELDS.templates.name).trim().toLowerCase() === draft.name.toLowerCase())) throw new Error("That template name is already in use.");
    const current = id ? await getRecord(TABLES.templates, id) : null;
    const revision = String(form.get("revision") || "");
    if (current && revisionOf(current) !== revision) throw new Error("Another editor changed this template. Reload before saving.");
    const originals = current ? readSteps(current, steps) : [];
    const allowedKeys = new Set(originals.map(s => s.key));
    if (draft.steps.some(s => !allowedKeys.has(s.key) && !s.key.startsWith("new-"))) throw new Error("A step does not belong to this template. Reload before saving.");
    const ids = await stageTemplateSteps(draft, originals, {
      name: FIELDS.steps.shortDescription, description: FIELDS.steps.longDescription,
      days: FIELDS.steps.days, roles: FIELDS.steps.roles, category: FIELDS.steps.category,
      dependencies: FIELDS.steps.dependancies,
    }, { create: values => createRecords(TABLES.steps, values), update: values => updateRecords(TABLES.steps, values) });
    // Staging never changes old steps or Work. Publish the completed list in one PATCH.
    if (id && revisionOf(await getRecord(TABLES.templates, id)) !== revision) throw new Error("Another editor saved while you were editing. Your revision was not published; reload before retrying.");
    const values = { [FIELDS.templates.name]: draft.name, [FIELDS.templates.status]: draft.status, [FIELDS.templates.steps]: ids };
    resultId = id ? (await updateRecord(TABLES.templates, id, values)).id : (await createRecords(TABLES.templates, [values]))[0].id;
  } catch (error) { return { error: error instanceof Error ? error.message : "Could not save this template." }; }
  revalidatePath("/", "layout");
  redirect(`/templates?id=${resultId}&saved=1`);
}

/**
 * Admin only. Deletes a template that no project uses,
 * together with the steps that belong only to it. Refuses standard profiles and
 * any template whose steps are still linked to project tasks.
 */
export async function deleteTemplate(templateId: string): Promise<{ error?: string }> {
  try {
    if (!hasSignInCredentials()) throw new Error("Sign-in is not set up on this server, so deleting templates is turned off.");
    const viewerId = await getViewerId();
    if (!/^rec[A-Za-z0-9]{14}$/.test(viewerId)) throw new Error("Your account does not have access. Please sign in again.");
    const viewer = await getRecord(TABLES.users, viewerId);
    if (fieldString(viewer.fields, FIELDS.users.status) !== "Active" || fieldString(viewer.fields, FIELDS.users.rights) !== "Admin") throw new Error("Only active Admins can delete templates.");
    if (!/^rec[A-Za-z0-9]{14}$/.test(templateId)) throw new Error("Invalid template.");
    const template = await getRecord(TABLES.templates, templateId);
    const stepIds = fieldIds(template.fields, FIELDS.templates.steps);
    const projects = (await listAllRecords(TABLES.session)).filter(r => fieldIds(r.fields, FIELDS.session.template).includes(templateId));
    const stepSet = new Set(stepIds);
    const usedSteps = new Set((await listAllRecords(TABLES.work)).flatMap(r => fieldIds(r.fields, FIELDS.work.steps)).filter(id => stepSet.has(id)));
    const reason = templateDeletionBlockedReason({ name: fieldString(template.fields, FIELDS.templates.name), projectCount: projects.length, usedStepCount: usedSteps.size });
    if (reason) throw new Error(reason);
    // Steps that also belong to another template are kept.
    const stepRecords = (await listAllRecords(TABLES.steps)).filter(r => stepSet.has(r.id));
    const ownSteps = stepRecords.filter(r => fieldIds(r.fields, FIELDS.steps.template).every(id => id === templateId)).map(r => r.id);
    // Dependencies point at steps; unlink-safe because Airtable clears links to deleted records.
    await deleteRecords(TABLES.templates, [templateId]);
    if (ownSteps.length) await deleteRecords(TABLES.steps, ownSteps);
  } catch (error) { return { error: error instanceof Error ? error.message : "Could not delete this template." }; }
  revalidatePath("/", "layout");
  return {};
}
