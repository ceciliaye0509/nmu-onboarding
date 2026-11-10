// Tests for moving Day 1 (CLAUDE.md > Timeline rules). Made-up records only.

import assert from "node:assert/strict";
import { test } from "node:test";

import { describeShift, planDayOneMove, type DayOneTask } from "./day-one.ts";

const OLD = "2027-02-26";
const NEW = "2027-03-12"; // 14 days later

function t(id: string, fields: Partial<DayOneTask>): DayOneTask {
  return { id, dueDate: "", savedDate: "", completed: false, ...fields };
}

test("open tasks move by the same number of days as Day 1", () => {
  const plan = planDayOneMove(OLD, NEW, [
    t("before", { dueDate: "2027-02-19", savedDate: "2027-02-19" }), // 7 days before Day 1
    t("after", { dueDate: "2027-03-08", savedDate: "2027-03-08" }), // 10 days after Day 1
  ]);
  assert.equal(plan.shiftDays, 14);
  assert.equal(plan.moved, 2);
  assert.deepEqual(plan.changes, [
    { id: "before", from: "2027-02-19", to: "2027-03-05" },
    { id: "after", from: "2027-03-08", to: "2027-03-22" },
  ]);
});

test("moving Day 1 earlier moves open tasks earlier, across month and year ends", () => {
  const plan = planDayOneMove("2027-01-05", "2026-12-29", [t("a", { dueDate: "2027-01-02", savedDate: "2027-01-02" })]);
  assert.equal(plan.shiftDays, -7);
  assert.deepEqual(plan.changes, [{ id: "a", from: "2027-01-02", to: "2026-12-26" }]);
});

test("a date adjusted by hand keeps its adjustment (ASSUMPTION, option A)", () => {
  // Template date would be 2027-02-19; an Admin moved it to 2027-02-15.
  const plan = planDayOneMove(OLD, NEW, [t("manual", { dueDate: "2027-02-15", savedDate: "2027-02-15" })]);
  assert.deepEqual(plan.changes, [{ id: "manual", from: "2027-02-15", to: "2027-03-01" }]);
});

test("completed tasks keep their dates", () => {
  const plan = planDayOneMove(OLD, NEW, [t("done", { dueDate: "2027-02-19", savedDate: "2027-02-19", completed: true })]);
  assert.equal(plan.kept, 1);
  assert.equal(plan.moved, 0);
  assert.deepEqual(plan.changes, []);
});

test("a completed task dated from Day 1 − Days gets its current date saved so it does not move", () => {
  const plan = planDayOneMove(OLD, NEW, [t("old", { dueDate: "2027-02-19", savedDate: "", completed: true })]);
  assert.deepEqual(plan.changes, [{ id: "old", from: "", to: "2027-02-19" }]);
});

test("an open task dated from Day 1 − Days gets the moved date saved", () => {
  const plan = planDayOneMove(OLD, NEW, [t("legacy", { dueDate: "2027-02-19", savedDate: "" })]);
  assert.deepEqual(plan.changes, [{ id: "legacy", from: "", to: "2027-03-05" }]);
});

test("tasks without a due date are left alone", () => {
  const plan = planDayOneMove(OLD, NEW, [t("none", {}), t("doneNone", { completed: true })]);
  assert.deepEqual(plan, { shiftDays: 14, moved: 0, kept: 0, changes: [] });
});

test("refuses a missing, invalid or unchanged Day 1", () => {
  assert.throws(() => planDayOneMove("", NEW, []), /no Day 1/);
  assert.throws(() => planDayOneMove(OLD, "03/12/2027", []), /as a date/);
  assert.throws(() => planDayOneMove(OLD, OLD, []), /same as the current/);
});

test("describeShift", () => {
  assert.equal(describeShift(14), "14 days later");
  assert.equal(describeShift(-1), "1 day earlier");
});
