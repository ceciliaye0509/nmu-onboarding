// In-memory records only: these tests never call Airtable.
import assert from "node:assert/strict";
import { test } from "node:test";
import { stageTemplateSteps, validateTemplate, type TemplateDraft, type TemplateRecord, type TemplateStep } from "./rules.ts";

const fields = { name: "name", description: "description", days: "days", roles: "roles", category: "category", dependencies: "dependencies" };
function step(key: string, patch: Partial<TemplateStep> = {}): TemplateStep {
  return { key, name: `Task ${key}`, description: "Original instructions", days: 7, roleIds: ["rolePM"], category: "Shipping", dependencyKeys: [], ...patch };
}
function draft(steps: TemplateStep[]): TemplateDraft { return { name: "YMCA", status: "Active", steps }; }
function memoryStore(originals: TemplateStep[]) {
  const records = new Map(originals.map(s => [s.key, { id: s.key, fields: { name: s.name, description: s.description, days: s.days, roles: [...s.roleIds], category: s.category, dependencies: [...s.dependencyKeys] } } as TemplateRecord]));
  const updates: TemplateRecord[] = [];
  let next = 1;
  return {
    records, updates,
    async create(values: Record<string, unknown>[]) {
      return values.map(value => {
        const record = { id: `revision${next++}`, fields: structuredClone(value) };
        records.set(record.id, record);
        return record;
      });
    },
    async update(values: TemplateRecord[]) {
      for (const value of values) {
        updates.push(value);
        Object.assign(records.get(value.id)!.fields, structuredClone(value.fields));
      }
    },
  };
}

test("editing a template preserves the records referenced by existing project tasks", async () => {
  const originals = [step("a"), step("b")];
  const store = memoryStore(originals);
  const oldRecords = structuredClone([...store.records.values()]);
  const existingWork = { stepId: "a", dueDate: "2026-11-13", owner: "staff", completedDate: "2026-11-06", notes: "Keep this history" };
  const savedWork = structuredClone(existingWork);
  const ids = await stageTemplateSteps(draft([step("a", { name: "New instructions", description: "Revised", days: 14, roleIds: [], category: "Materials" }), step("b")]), originals, fields, store);
  assert.notEqual(ids[0], existingWork.stepId);
  assert.equal(ids[1], "b");
  assert.deepEqual(oldRecords.map(r => store.records.get(r.id)), oldRecords);
  assert.deepEqual(existingWork, savedWork);
  assert.equal(store.records.get(ids[0])!.fields.name, "New instructions");
});

test("reordering, renaming and deactivating a template need no step writes", async () => {
  const originals = [step("a"), step("b")];
  const store = memoryStore(originals);
  const ids = await stageTemplateSteps({ name: "Renamed YMCA", status: "Inactive", steps: [originals[1], originals[0]] }, originals, fields, store);
  assert.deepEqual(ids, ["b", "a"]);
  assert.equal(store.records.size, 2);
  assert.deepEqual(store.updates, []);
});

test("removing a template step only removes its link from the new ordered list", async () => {
  const originals = [step("a"), step("b")];
  const store = memoryStore(originals);
  const ids = await stageTemplateSteps(draft([originals[1]]), originals, fields, store);
  assert.deepEqual(ids, ["b"]);
  assert.equal(store.records.get("a")!.fields.name, "Task a");
  assert.equal(store.records.size, 2);
});

test("changed dependency chains point to the new revision while historical chains remain intact", async () => {
  const originals = [step("a"), step("b", { dependencyKeys: ["a"] }), step("c", { dependencyKeys: ["b", "external"] }), step("unrelated")];
  const store = memoryStore(originals);
  const before = structuredClone([...store.records.values()]);
  const ids = await stageTemplateSteps(draft([{ ...originals[0], days: 10 }, ...originals.slice(1)]), originals, fields, store);
  assert.equal(ids[3], "unrelated");
  assert.deepEqual(store.records.get(ids[1])!.fields.dependencies, [ids[0]]);
  assert.deepEqual(store.records.get(ids[2])!.fields.dependencies, [ids[1], "external"]);
  assert.deepEqual(before.map(r => store.records.get(r.id)), before);
  assert.ok(store.updates.every(r => !originals.some(s => s.key === r.id)));
});

test("new templates preserve step order, custom task types and negative date offsets", async () => {
  const store = memoryStore([]);
  const ids = await stageTemplateSteps(draft([step("new-a", { category: "Partnerships", days: -14 }), step("new-b", { dependencyKeys: ["new-a"] })]), [], fields, store);
  assert.equal(store.records.get(ids[0])!.fields.category, "Partnerships");
  assert.equal(store.records.get(ids[0])!.fields.days, -14);
  assert.deepEqual(store.records.get(ids[1])!.fields.dependencies, [ids[0]]);
});

test("an incomplete or failed staged save never returns a list to publish", async () => {
  const value = draft([step("new-a"), step("new-b", { dependencyKeys: ["new-a"] })]);
  let dependencyWrites = 0;
  await assert.rejects(stageTemplateSteps(value, [], fields, { create: async () => [{ id: "one", fields: {} }], update: async () => { dependencyWrites++; } }), /published template was kept/);
  assert.equal(dependencyWrites, 0);
  const store = memoryStore([]);
  await assert.rejects(stageTemplateSteps(value, [], fields, { create: store.create, update: async () => { throw new Error("Network unavailable"); } }), /Network unavailable/);
});

test("invalid template edits are rejected before any records can be staged", () => {
  const validate = (steps: TemplateStep[]) => validateTemplate(draft(steps), new Set(["rolePM"]), new Set(["external"]));
  assert.throws(() => validate([step("a", { days: null })]), /whole number/);
  assert.throws(() => validate([step("a", { days: 1.5 })]), /whole number/);
  assert.throws(() => validate([step("a", { roleIds: ["deleted-role"] })]), /job title no longer exists/);
  assert.throws(() => validate([step("a"), step("a")]), /Duplicate/);
  assert.throws(() => validate([step("a", { dependencyKeys: ["a"] })]), /dependency no longer exists/);
  assert.throws(() => validate([step("a", { dependencyKeys: ["missing"] })]), /dependency no longer exists/);
  assert.equal(validate([step("a", { dependencyKeys: ["external"], category: "Custom" })]).steps[0].category, "Custom");
});

import { templateDeletionBlockedReason } from "./rules.ts";

test("standard templates, templates in use and templates with used steps cannot be deleted", () => {
  assert.match(templateDeletionBlockedReason({ name: "NonYMCA", projectCount: 0, usedStepCount: 0 }), /standard/);
  assert.match(templateDeletionBlockedReason({ name: "Summer Camp", projectCount: 2, usedStepCount: 0 }), /^2 projects use this template/);
  assert.match(templateDeletionBlockedReason({ name: "Summer Camp", projectCount: 1, usedStepCount: 0 }), /^1 project uses this template/);
  assert.match(templateDeletionBlockedReason({ name: "Summer Camp", projectCount: 0, usedStepCount: 3 }), /3 of its steps/);
  assert.equal(templateDeletionBlockedReason({ name: "Summer Camp", projectCount: 0, usedStepCount: 0 }), "");
});

import { copyTemplateSteps } from "./rules.ts";

test("copying a template gives fresh keys and keeps dependencies between copied steps", () => {
  const original: TemplateStep[] = [
    { key: "recA", name: "A", description: "", days: 10, roleIds: ["r1"], category: "", dependencyKeys: [] },
    { key: "recB", name: "B", description: "", days: 5, roleIds: [], category: "", dependencyKeys: ["recA", "recOutside"] },
  ];
  const copy = copyTemplateSteps(original);
  assert.ok(copy.every((s) => s.key.startsWith("new-")));
  assert.deepEqual(copy[1].dependencyKeys, [copy[0].key]);
  assert.equal(original[0].key, "recA");
});
