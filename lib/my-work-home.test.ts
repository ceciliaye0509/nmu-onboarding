import assert from "node:assert/strict";
import { test } from "node:test";

import { firstName, greeting, hourPacific, longDate, nextLaunches } from "./my-work-home.ts";

test("greeting follows the Pacific hour", () => {
  assert.equal(greeting(0), "Good morning");
  assert.equal(greeting(11), "Good morning");
  assert.equal(greeting(12), "Good afternoon");
  assert.equal(greeting(17), "Good afternoon");
  assert.equal(greeting(18), "Good evening");
  assert.equal(greeting(23), "Good evening");
});

test("hourPacific reads the hour in Pacific time, not UTC", () => {
  // 2026-11-30 17:30 UTC is 9:30 AM in Seattle (PST, UTC−8).
  assert.equal(hourPacific(new Date("2026-11-30T17:30:00Z")), 9);
  // 2026-07-01 03:00 UTC is 8 PM on June 30 in Seattle (PDT, UTC−7).
  assert.equal(hourPacific(new Date("2026-07-01T03:00:00Z")), 20);
});

test("firstName takes the first word", () => {
  assert.equal(firstName("Alex Kim"), "Alex");
  assert.equal(firstName("  Sam  "), "Sam");
  assert.equal(firstName(""), "");
});

test("longDate writes the date out without shifting the day", () => {
  assert.equal(longDate("2026-11-30"), "Monday, November 30, 2026");
  assert.equal(longDate("2027-01-01"), "Friday, January 1, 2027");
  assert.equal(longDate("not a date"), "not a date");
});

test("nextLaunches lists active projects from today on, earliest first, at most 5", () => {
  const projects = [
    { id: "late", startDate: "2027-05-01", active: true },
    { id: "started", startDate: "2026-11-29", active: true },
    { id: "today", startDate: "2026-11-30", active: true },
    { id: "closed", startDate: "2026-12-10", active: false },
    { id: "nodate", startDate: "", active: true },
    { id: "a", startDate: "2027-01-01", active: true },
    { id: "b", startDate: "2027-02-01", active: true },
    { id: "c", startDate: "2027-03-01", active: true },
    { id: "d", startDate: "2027-04-01", active: true },
  ];
  const tasks = [
    { projectId: "today", status: "done" },
    { projectId: "today", status: "overdue" },
    { projectId: "a", status: "upcoming" },
  ];
  const launches = nextLaunches(projects, tasks, "2026-11-30");
  assert.deepEqual(launches.map((l) => l.project.id), ["today", "a", "b", "c", "d"]);
  assert.deepEqual(launches[0], { project: projects[2], daysAway: 0, done: 1, total: 2 });
  assert.equal(launches[1].daysAway, 32);
  assert.deepEqual([launches[1].done, launches[1].total], [0, 1]);
  assert.deepEqual([launches[2].done, launches[2].total], [0, 0]);
});

test("workSummary says what needs attention", async () => {
  const { workSummary } = await import("./my-work-home.ts");
  assert.equal(workSummary(2, 4), "You have 2 tasks overdue and 4 tasks due in the next 7 days.");
  assert.equal(workSummary(1, 0), "You have 1 task overdue. Nothing else is due in the next 7 days.");
  assert.equal(workSummary(0, 1), "You have 1 task due in the next 7 days. Nothing is overdue.");
  assert.equal(workSummary(0, 0), "Nothing is overdue or due in the next 7 days.");
});
