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

// ---- Quick due-date choices (Today, This week, This month) ----
import { presetRange } from "./task-filters.ts";

test("week runs Monday to Sunday and month is the calendar month (ASSUMPTION)", () => {
  assert.deepEqual(presetRange("today", "2026-11-11"), { from: "2026-11-11", through: "2026-11-11" });
  assert.deepEqual(presetRange("week", "2026-11-11"), { from: "2026-11-09", through: "2026-11-15" }); // Wednesday
  assert.deepEqual(presetRange("week", "2026-11-09"), { from: "2026-11-09", through: "2026-11-15" }); // Monday
  assert.deepEqual(presetRange("week", "2026-11-15"), { from: "2026-11-09", through: "2026-11-15" }); // Sunday
  assert.deepEqual(presetRange("week", "2026-12-31"), { from: "2026-12-28", through: "2027-01-03" }); // across the year
  assert.deepEqual(presetRange("month", "2026-11-11"), { from: "2026-11-01", through: "2026-11-30" });
  assert.deepEqual(presetRange("month", "2026-12-05"), { from: "2026-12-01", through: "2026-12-31" });
  assert.deepEqual(presetRange("month", "2028-02-10"), { from: "2028-02-01", through: "2028-02-29" }); // leap year
  assert.equal(presetRange("all", "2026-11-11"), null);
  assert.equal(presetRange("custom", "2026-11-11"), null);
});

const dated = [
  { id: "late", program: "", state: "", city: "", category: "", dueDate: "2026-11-02", status: "overdue" },
  { id: "doneLate", program: "", state: "", city: "", category: "", dueDate: "2026-11-02", status: "done" },
  { id: "today", program: "", state: "", city: "", category: "", dueDate: "2026-11-11", status: "due-soon" },
  { id: "sunday", program: "", state: "", city: "", category: "", dueDate: "2026-11-15", status: "due-soon" },
  { id: "nextWeek", program: "", state: "", city: "", category: "", dueDate: "2026-11-20", status: "upcoming" },
  { id: "december", program: "", state: "", city: "", category: "", dueDate: "2026-12-01", status: "upcoming" },
  { id: "undated", program: "", state: "", city: "", category: "", dueDate: "", status: "no-date" },
];
const ids = (dates: "all" | "overdue" | "today" | "week" | "month") => filterTasks(dated, { ...EMPTY_TASK_FILTERS, dates }, "2026-11-11").map(t => t.id);

test("Today, This week and This month show exactly their range; Overdue has its own choice (ASSUMPTION)", () => {
  assert.deepEqual(ids("today"), ["today"]);
  assert.deepEqual(ids("week"), ["today", "sunday"]);
  assert.deepEqual(ids("month"), ["late", "doneLate", "today", "sunday", "nextWeek"]); // due this month, including late and done
  assert.deepEqual(ids("overdue"), ["late"]); // open and past due only
  assert.deepEqual(ids("all"), dated.map(t => t.id));
  assert.equal(presetRange("overdue", "2026-11-11"), null);
});

test("Overdue combines with the other filters", () => {
  const withState = dated.map(t => ({ ...t, state: t.id === "late" ? "WA" : "OR" }));
  assert.deepEqual(filterTasks(withState, { ...EMPTY_TASK_FILTERS, dates: "overdue", state: "WA" }, "2026-11-11").map(t => t.id), ["late"]);
  assert.deepEqual(filterTasks(withState, { ...EMPTY_TASK_FILTERS, dates: "overdue", state: "OR" }, "2026-11-11"), []);
});

test("quick choices ignore leftover typed dates, and a custom range stays exact", () => {
  assert.deepEqual(filterTasks(dated, { ...EMPTY_TASK_FILTERS, dates: "today", from: "bad" }, "2026-11-11").map(t => t.id), ["today"]);
  assert.deepEqual(filterTasks(dated, { ...EMPTY_TASK_FILTERS, dates: "custom", from: "11/10/2026", through: "11/16/2026" }, "2026-11-11").map(t => t.id), ["today", "sunday"]);
});
