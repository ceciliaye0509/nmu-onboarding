import "server-only";
import { cache } from "react";
import { fieldIds, fieldString, listPageRecords, type AirtableRecord } from "@/lib/airtable/client";
import { FIELDS, TABLES } from "@/lib/airtable/ids";
import type { TemplateStep } from "./rules";
export type EditableTemplate = { id: string; name: string; status: "Active" | "Inactive"; steps: TemplateStep[]; revision: string };
export type TemplateRole = { id: string; name: string };
export function readSteps(template: AirtableRecord, records: AirtableRecord[]): TemplateStep[] {
  const byId = new Map(records.map(r => [r.id, r]));
  return fieldIds(template.fields, FIELDS.templates.steps).map(id => {
    const record = byId.get(id);
    if (!record) throw new Error("This template references a missing step. Check Airtable before editing it.");
    const f = record.fields, S = FIELDS.steps;
    return { key: id, name: fieldString(f, S.shortDescription), description: fieldString(f, S.longDescription), days: typeof f[S.days] === "number" ? f[S.days] as number : null, roleIds: fieldIds(f, S.roles), category: fieldString(f, S.category), dependencyKeys: fieldIds(f, S.dependancies) };
  });
}
export function revisionOf(template: AirtableRecord): string {
  return JSON.stringify([fieldString(template.fields, FIELDS.templates.name), fieldString(template.fields, FIELDS.templates.status), fieldIds(template.fields, FIELDS.templates.steps)]);
}
export const loadTemplates = cache(async () => {
  const roles = await listPageRecords(TABLES.roles);
  const templates = await listPageRecords(TABLES.templates);
  const steps = await listPageRecords(TABLES.steps);
  return {
    roles: roles.map(r => ({ id: r.id, name: fieldString(r.fields, FIELDS.roles.name) })) as TemplateRole[],
    templates: templates.map(t => ({ id: t.id, name: fieldString(t.fields, FIELDS.templates.name), status: fieldString(t.fields, FIELDS.templates.status) === "Active" ? "Active" : "Inactive", steps: readSteps(t, steps), revision: revisionOf(t) })) as EditableTemplate[],
  };
});
