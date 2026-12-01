import assert from "node:assert/strict";
import { test } from "node:test";

import { BUSY_WEEK_OPEN_TASKS, chooseMonth, dayOnesByDay, isMonth, monthTitle, monthWeeks, shiftMonth, tasksByDay, weekLoad, weekStart } from "./month-calendar.ts";

test("isMonth accepts YYYY-MM with a real month only", () => {
  assert.equal(isMonth("2026-11"), true);
  assert.equal(isMonth("2026-13"), false);
  assert.equal(isMonth("2026-00"), false);
  assert.equal(isMonth("2026-1"), false);
  assert.equal(isMonth("nov"), false);
});

test("chooseMonth falls back to today's month", () => {
  assert.equal(chooseMonth("2027-02", "2026-11-24"), "2027-02");
  assert.equal(chooseMonth(undefined, "2026-11-24"), "2026-11");
  assert.equal(chooseMonth("2027-99", "2026-11-24"), "2026-11");
});

test("shiftMonth crosses years both ways", () => {
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
  assert.equal(shiftMonth("2026-11", 0), "2026-11");
  assert.equal(shiftMonth("2026-11", 14), "2028-01");
});

test("monthTitle names the month", () => {
  assert.equal(monthTitle("2026-11"), "November 2026");
});

test("monthWeeks starts on Sunday and covers the whole month", () => {
  // November 2026: the 1st is a Sunday, the 30th a Monday.
  const nov = monthWeeks("2026-11");
  assert.equal(nov.length, 5);
  assert.equal(nov[0][0], "2026-11-01");
  assert.equal(nov[4][6], "2026-12-05");
  for (const week of nov) assert.equal(week.length, 7);

  // February 2026 starts on a Sunday and has 28 days: exactly four weeks.
  const feb = monthWeeks("2026-02");
  assert.equal(feb.length, 4);
  assert.equal(feb[0][0], "2026-02-01");
  assert.equal(feb[3][6], "2026-02-28");

  // August 2026 starts on a Saturday: six weeks, starting in July.
  const aug = monthWeeks("2026-08");
  assert.equal(aug.length, 6);
  assert.equal(aug[0][0], "2026-07-26");
  assert.equal(aug[0][6], "2026-08-01");
  assert.ok(aug[5].includes("2026-08-31"));
});

test("tasksByDay groups by due date, in range, overdue first and done last", () => {
  const tasks = [
    { name: "B open", dueDate: "2026-11-10", status: "upcoming" },
    { name: "Done", dueDate: "2026-11-10", status: "done" },
    { name: "Late", dueDate: "2026-11-10", status: "overdue" },
    { name: "A open", dueDate: "2026-11-10", status: "due-soon" },
    { name: "No date", dueDate: "", status: "no-date" },
    { name: "Too late", dueDate: "2026-12-20", status: "upcoming" },
    { name: "Other day", dueDate: "2026-11-11", status: "upcoming" },
  ];
  const days = tasksByDay(tasks, "2026-11-01", "2026-12-05");
  assert.deepEqual(days.get("2026-11-10")?.map((t) => t.name), ["Late", "A open", "B open", "Done"]);
  assert.deepEqual(days.get("2026-11-11")?.map((t) => t.name), ["Other day"]);
  assert.equal(days.has("2026-12-20"), false);
  assert.equal([...days.values()].flat().some((t) => t.name === "No date"), false);
});

test("weekStart is the Sunday on or before a date", () => {
  assert.equal(weekStart("2026-12-02"), "2026-11-29");
  assert.equal(weekStart("2026-11-29"), "2026-11-29");
  assert.equal(weekStart("2026-12-05"), "2026-11-29");
});

test("dayOnesByDay groups projects by Day 1 inside the range", () => {
  const projects = [
    { id: "a", startDate: "2026-12-14" },
    { id: "b", startDate: "2026-12-14" },
    { id: "c", startDate: "2027-01-11" },
    { id: "d", startDate: "" },
  ];
  const days = dayOnesByDay(projects, "2026-11-29", "2027-01-02");
  assert.deepEqual([...days.keys()], ["2026-12-14"]);
  assert.deepEqual(days.get("2026-12-14")!.map((p) => p.id), ["a", "b"]);
});

test("weekLoad counts open tasks and projects, and flags busy weeks that are not over", () => {
  const task = (dueDate: string, projectId: string, status = "upcoming") => ({ dueDate, projectId, status });
  const many = Array.from({ length: BUSY_WEEK_OPEN_TASKS }, (_, i) => task("2026-12-07", i % 2 ? "a" : "b"));
  assert.deepEqual(weekLoad(many, "2026-12-06", "2026-11-30"), { open: BUSY_WEEK_OPEN_TASKS, projects: 2, busy: true });
  // Done tasks and tasks outside the week do not count.
  const mixed = [...many.slice(1), task("2026-12-07", "a", "done"), task("2026-12-12", "c"), task("2026-12-13", "a")];
  assert.deepEqual(weekLoad(mixed, "2026-12-06", "2026-11-30"), { open: BUSY_WEEK_OPEN_TASKS, projects: 3, busy: true });
  assert.equal(weekLoad(many.slice(1), "2026-12-06", "2026-11-30").busy, false);
  // A week that is already over is never busy.
  assert.equal(weekLoad(many, "2026-12-06", "2026-12-13").busy, false);
  assert.equal(weekLoad(many, "2026-12-06", "2026-12-12").busy, true);
});
