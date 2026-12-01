import assert from "node:assert/strict";
import { test } from "node:test";

import { launchCheck, weekRange } from "./launch-check.ts";
import { BUSY_WEEK_OPEN_TASKS } from "./month-calendar.ts";

const other = (dueDate: string, projectLabel: string) => ({ dueDate, projectId: projectLabel, projectLabel });

test("launchCheck adds this project's tasks to the other projects' week by week", () => {
  const mine = ["2026-12-07", "2026-12-08", "2026-12-21"];
  const others = [
    ...Array.from({ length: BUSY_WEEK_OPEN_TASKS - 2 }, () => other("2026-12-09", "Austin")),
    other("2026-12-10", "Chicago"),
    other("2026-12-14", "Chicago"), // the next week
  ];
  const check = launchCheck(mine, others, "2026-11-30");
  assert.deepEqual(check.weeks.map((w) => w.start), ["2026-12-06", "2026-12-20"]);
  assert.deepEqual(check.weeks[0], {
    start: "2026-12-06",
    mine: 2,
    others: [{ label: "Austin", count: BUSY_WEEK_OPEN_TASKS - 2 }, { label: "Chicago", count: 1 }],
    total: BUSY_WEEK_OPEN_TASKS + 1,
    busy: true,
  });
  assert.deepEqual(check.weeks[1], { start: "2026-12-20", mine: 1, others: [], total: 1, busy: false });
  assert.deepEqual(check.heaviest.map((w) => w.start), ["2026-12-06", "2026-12-20"]);
  assert.equal(check.busiest?.start, "2026-12-06");
  assert.equal(check.alreadyOverdue, 0);
});

test("launchCheck counts tasks that would already be overdue and skips weeks that are over", () => {
  const check = launchCheck(["2026-11-02", "2026-11-29", "2026-11-30", "2026-12-01", ""], [], "2026-11-30");
  assert.equal(check.alreadyOverdue, 2);
  // Nov 29 is in this week (Sunday Nov 29), so it still shows; Nov 2 does not.
  assert.deepEqual(check.weeks.map((w) => [w.start, w.mine]), [["2026-11-29", 3]]);
  assert.equal(launchCheck([], [], "2026-11-30").busiest, null);
});

test("weekRange writes a week in words", () => {
  assert.equal(weekRange("2026-12-20"), "Dec 20–26");
  assert.equal(weekRange("2026-12-27"), "Dec 27 – Jan 2");
});
