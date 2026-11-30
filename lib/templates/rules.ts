// Pure template validation and copy-on-write rules, tested without Airtable.
import { plural } from "../plural.ts";

export const DEFAULT_CATEGORIES = ["Administrative", "Funding", "Shipping", "Materials"];
export type TemplateStep = {
  key: string;
  name: string;
  description: string;
  days: number | null;
  roleIds: string[];
  category: string;
  dependencyKeys: string[];
};
export type TemplateDraft = { name: string; status: "Active" | "Inactive"; steps: TemplateStep[] };
export type TemplateRecord = { id: string; fields: Record<string, unknown> };
export type StepFields = { name: string; description: string; days: string; roles: string; category: string; dependencies: string };

function string(value: unknown, label: string, max: number, required = false): string {
  if (typeof value !== "string" || value.trim().length > max || (required && !value.trim())) throw new Error(`${label}: enter ${required ? "a value of " : ""}at most ${max} characters.`);
  return value.trim();
}
function strings(value: unknown): string[] {
  if (!Array.isArray(value) || value.some(v => typeof v !== "string")) throw new Error("Invalid job title or dependency selection.");
  return [...new Set(value)] as string[];
}
export function validateTemplate(value: unknown, roleIds: Set<string>, dependencyIds: Set<string>): TemplateDraft {
  if (!value || typeof value !== "object") throw new Error("Invalid template.");
  const v = value as Record<string, unknown>;
  const name = string(v.name, "Template name", 120, true);
  if (v.status !== "Active" && v.status !== "Inactive") throw new Error("Invalid template status.");
  if (!Array.isArray(v.steps) || v.steps.length > 300) throw new Error("A template can have at most 300 steps.");
  const steps = v.steps.map((raw, index): TemplateStep => {
    if (!raw || typeof raw !== "object") throw new Error("Invalid step.");
    const s = raw as Record<string, unknown>;
    if (typeof s.days !== "number" || !Number.isInteger(s.days) || Math.abs(s.days) > 36500) throw new Error(`Step ${index + 1}: Days must be a whole number between -36500 and 36500.`);
    const roles = strings(s.roleIds);
    if (roles.some(id => !roleIds.has(id))) throw new Error(`Step ${index + 1}: a selected job title no longer exists. Reload before saving.`);
    return { key: string(s.key, "Step key", 100, true), name: string(s.name, `Step ${index + 1} name`, 300, true), description: string(s.description, "Description", 10000), days: s.days, roleIds: roles, category: string(s.category, "Task type", 80), dependencyKeys: strings(s.dependencyKeys) };
  });
  const keys = new Set(steps.map(s => s.key));
  if (keys.size !== steps.length) throw new Error("Duplicate steps. Reload the template.");
  for (const step of steps) {
    if (step.dependencyKeys.some(key => key === step.key || (!keys.has(key) && !dependencyIds.has(key)))) throw new Error("A dependency no longer exists. Reload the template.");
  }
  return { name, status: v.status, steps };
}
export function stepContent(step: TemplateStep): string {
  return JSON.stringify([step.name, step.description, step.days, step.roleIds, step.category, step.dependencyKeys]);
}
/** Only changed steps and their dependents receive new records. Old records are never patched.
 * The caller publishes the complete ordered links only after this succeeds. */
export async function stageTemplateSteps(draft: TemplateDraft, originals: TemplateStep[], fields: StepFields, store: {
  create: (fields: Record<string, unknown>[]) => Promise<TemplateRecord[]>;
  update: (records: TemplateRecord[]) => Promise<void>;
}): Promise<string[]> {
  const old = new Map(originals.map(s => [s.key, s]));
  const changed = new Set(draft.steps.filter(s => !old.has(s.key) || stepContent(s) !== stepContent(old.get(s.key)!)).map(s => s.key));
  // A dependent must also be copied before its reference can point to the new revision.
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const step of draft.steps) if (!changed.has(step.key) && step.dependencyKeys.some(key => changed.has(key))) {
      changed.add(step.key); expanded = true;
    }
  }
  const pending = draft.steps.filter(s => changed.has(s.key));
  const created = pending.length ? await store.create(pending.map(s => ({
    [fields.name]: s.name, [fields.description]: s.description, [fields.days]: s.days,
    [fields.roles]: s.roleIds, [fields.category]: s.category,
  }))) : [];
  if (created.length !== pending.length) throw new Error("The full template revision could not be saved. The published template was kept.");
  const idByKey = new Map(draft.steps.map(s => [s.key, s.key]));
  pending.forEach((s, i) => idByKey.set(s.key, created[i].id));
  const dependencies = pending.flatMap((s, i) => s.dependencyKeys.length ? [{ id: created[i].id, fields: { [fields.dependencies]: s.dependencyKeys.map(key => idByKey.get(key) || key) } }] : []);
  if (dependencies.length) await store.update(dependencies);
  return draft.steps.map(s => idByKey.get(s.key)!);
}

/** The two standard profiles can never be deleted from the app. */
export const PROTECTED_TEMPLATE_NAMES = ["nonymca", "ymca"];

/** Why a template cannot be deleted, or "" if it can. */
export function templateDeletionBlockedReason(input: { name: string; projectCount: number; usedStepCount: number }): string {
  if (PROTECTED_TEMPLATE_NAMES.includes(input.name.trim().toLowerCase())) return "This is a standard task template, so it cannot be deleted here.";
  if (input.projectCount > 0) return `${plural(input.projectCount, "project")} ${input.projectCount === 1 ? "uses" : "use"} this template. Delete or change them first. Nothing was deleted.`;
  if (input.usedStepCount > 0) return `${input.usedStepCount} of its steps are still linked to tasks in a project. Nothing was deleted.`;
  return "";
}

/**
 * Copies steps for a new template: every step gets a fresh "new-" key, and
 * dependencies that point at another copied step follow it. Dependencies on
 * steps outside the copy are dropped. Nothing is written to Airtable here.
 */
export function copyTemplateSteps(steps: TemplateStep[]): TemplateStep[] {
  const keyMap = new Map(steps.map((s, i) => [s.key, `new-copy-${i}`]));
  return steps.map((s) => ({
    ...s,
    key: keyMap.get(s.key)!,
    roleIds: [...s.roleIds],
    dependencyKeys: s.dependencyKeys.flatMap((k) => (keyMap.has(k) ? [keyMap.get(k)!] : [])),
  }));
}
