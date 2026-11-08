import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_TASK_FILTERS, filterTasks, parseFilterDate, taskFilterError } from "./task-filters.ts";

const tasks = [
  { id: "a", program: "YMCA", state: "WA", city: "Seattle", category: "Shipping", dueDate: "2026-11-06" },
  { id: "b", program: "YMCA", state: "WA", city: "Tacoma", category: "Funding", dueDate: "2026-11-07" },
  { id: "c", program: "LTS", state: "OR", city: "Portland", category: "Shipping", dueDate: "2026-11-08" },
  { id: "d", program: "YMCA", state: "WA", city: "Seattle", category: "Shipping", dueDate: "" },
  { id: "e", program: "", state: "", city: "", category: "", dueDate: "2026-11-09" },
];
test("each task filter uses its own field, and combined filters all have to match", () => {
  assert.deepEqual(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, program: "YMCA" }).map(t => t.id), ["a", "b", "d"]);
  assert.deepEqual(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, state: "OR" }).map(t => t.id), ["c"]);
  assert.deepEqual(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, city: "Tacoma" }).map(t => t.id), ["b"]);
  assert.deepEqual(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, category: "Funding" }).map(t => t.id), ["b"]);
  assert.deepEqual(filterTasks(tasks, { program: "YMCA", state: "WA", city: "Seattle", category: "Shipping", from: "11/06/2026", through: "11/06/2026" }).map(t => t.id), ["a"]);
  assert.deepEqual(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, city: "Seattle", state: "OR" }), []);
});
test("date bounds are inclusive, support either endpoint, and exclude undated tasks only when used", () => {
  assert.deepEqual(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, from: "11/06/2026", through: "11/08/2026" }).map(t => t.id), ["a", "b", "c"]);
  assert.deepEqual(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, from: "11/08/2026" }).map(t => t.id), ["c", "e"]);
  assert.deepEqual(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, through: "11/07/2026" }).map(t => t.id), ["a", "b"]);
  assert.deepEqual(filterTasks(tasks, EMPTY_TASK_FILTERS), tasks);
});
test("blank fields remain explicitly filterable without guessing a type or location", () => {
  for (const key of ["program", "state", "city", "category"] as const) {
    assert.deepEqual(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, [key]: "__none__" }).map(t => t.id), ["e"]);
  }
});
test("US and ISO dates validate real calendar days independently of browser locale", () => {
  assert.equal(parseFilterDate(" 2/29/2028 "), "2028-02-29");
  assert.equal(parseFilterDate("2026-11-06"), "2026-11-06");
  for (const value of ["02/29/2027", "02/30/2026", "13/01/2026", "11/06/26", "2026-11-31", "年/月/日"]) assert.equal(parseFilterDate(value), "");
});
test("invalid or reversed ranges show an error rather than silently ignoring the dates", () => {
  const invalid = { ...EMPTY_TASK_FILTERS, from: "02/30/2026" };
  const reversed = { ...EMPTY_TASK_FILTERS, from: "11/08/2026", through: "11/06/2026" };
  assert.match(taskFilterError(invalid), /MM\/DD\/YYYY/);
  assert.match(taskFilterError(reversed), /on or before/);
  assert.deepEqual(filterTasks(tasks, invalid), []);
  assert.deepEqual(filterTasks(tasks, reversed), []);
});
test("filtering preserves incoming due-date order and cannot expose tasks outside the supplied scope", () => {
  const authorized = [tasks[2], tasks[0]];
  const before = structuredClone(authorized);
  assert.deepEqual(filterTasks(authorized, { ...EMPTY_TASK_FILTERS, category: "Shipping" }).map(t => t.id), ["c", "a"]);
  assert.deepEqual(filterTasks(authorized, { ...EMPTY_TASK_FILTERS, category: "Funding" }), []);
  assert.deepEqual(authorized, before);
});
