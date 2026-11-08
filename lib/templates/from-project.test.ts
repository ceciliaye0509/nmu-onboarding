import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays } from "../dates.ts";
import { tasksToTemplateSteps, templateRoleIds } from "./from-project.ts";

const task = (name: string, dueDate: string, extra = {}) => ({ name, description: "", dueDate, roleIds: [], category: "", ...extra });

test("days is how many days before Day 1 the task was due", () => {
  const { steps } = tasksToTemplateSteps([task("Email", "2027-03-01"), task("Report", "2027-03-11"), task("Book", "2027-02-01")], "2027-03-01");
  assert.deepEqual(steps.map((s) => [s.name, s.days]), [["Book", 28], ["Email", 0], ["Report", -10]]);
});

test("Day 1 plus the saved days gives back the original due date", () => {
  const start = "2027-05-20";
  const { steps } = tasksToTemplateSteps([task("A", "2027-04-02")], start);
  assert.equal(addDays(start, -(steps[0].days as number)), "2027-04-02");
});

test("tasks without a due date or name are skipped and reported", () => {
  const { steps, skipped } = tasksToTemplateSteps([task("Has date", "2027-03-01"), task("No date", ""), task("  ", "2027-03-02")], "2027-03-01");
  assert.equal(steps.length, 1);
  assert.deepEqual(skipped, ["No date", "(unnamed task)"]);
});

test("keeps roles and task type, drops duplicate roles, gives new-keys", () => {
  const { steps } = tasksToTemplateSteps([task("A", "2027-03-01", { roleIds: ["r1", "r1", "r2"], category: " Funding " })], "2027-03-01");
  assert.deepEqual(steps[0].roleIds, ["r1", "r2"]);
  assert.equal(steps[0].category, "Funding");
  assert.ok(steps[0].key.startsWith("new-"));
});

test("a project without a real Day 1 cannot be saved as a template", () => {
  assert.throws(() => tasksToTemplateSteps([task("A", "2027-03-01")], ""), /no Day 1/);
});

test("a task's owners become their roles in the template, added to its own roles", () => {
  const users = [{ id: "uJane", roleIds: ["rGrant"] }, { id: "uJordan", roleIds: ["rPM"] }, { id: "uNoRole", roleIds: [] }];
  assert.deepEqual(templateRoleIds({ assignedRoleIds: [], ownerIds: ["uJane"] }, users), ["rGrant"]);
  assert.deepEqual(templateRoleIds({ assignedRoleIds: ["rPM"], ownerIds: ["uJane", "uJordan"] }, users), ["rPM", "rGrant"]);
  assert.deepEqual(templateRoleIds({ assignedRoleIds: [], ownerIds: ["uNoRole", "uMissing"] }, users), []);
});
