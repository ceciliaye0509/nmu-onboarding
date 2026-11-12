// Tests for the "Add to Google Calendar" link. Made-up records only.

import assert from "node:assert/strict";
import { test } from "node:test";

import { googleCalendarUrl } from "./google-calendar.ts";

const task = {
  name: "Send the host the insurance paperwork",
  dueDate: "2027-02-28",
  projectName: "02/26/2027 - Seattle WA - Test Site",
  taskUrl: "http://localhost:3000/tasks/recTEST00000000001",
};

test("makes an all-day event on the due date (end date is the next day)", () => {
  const url = new URL(googleCalendarUrl(task));
  assert.equal(url.origin + url.pathname, "https://calendar.google.com/calendar/render");
  assert.equal(url.searchParams.get("action"), "TEMPLATE");
  assert.equal(url.searchParams.get("dates"), "20270228/20270301");
  assert.equal(url.searchParams.get("text"), task.name);
});

test("the description names the project and links back to the task", () => {
  const details = new URL(googleCalendarUrl(task)).searchParams.get("details") ?? "";
  assert.match(details, /Project: 02\/26\/2027 - Seattle WA - Test Site/);
  assert.match(details, /Open the task: http:\/\/localhost:3000\/tasks\/recTEST00000000001/);
});

test("the last day of a year rolls over correctly", () => {
  const url = new URL(googleCalendarUrl({ ...task, dueDate: "2026-12-31" }));
  assert.equal(url.searchParams.get("dates"), "20261231/20270101");
});

test("no link when the task has no real due date", () => {
  assert.equal(googleCalendarUrl({ ...task, dueDate: "" }), "");
  assert.equal(googleCalendarUrl({ ...task, dueDate: "2027-02-30" }), "");
});

test("special characters in the task name are encoded safely", () => {
  const name = "Ask host & coach: confirm #lanes / 50% capacity?";
  const url = new URL(googleCalendarUrl({ ...task, name }));
  assert.equal(url.searchParams.get("text"), name);
});
