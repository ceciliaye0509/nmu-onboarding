import assert from "node:assert/strict";
import { test } from "node:test";

import { describeDayOffset } from "./day-offset.ts";

test("describeDayOffset says before, on or after Day 1", () => {
  assert.equal(describeDayOffset(0), "On Day 1");
  assert.equal(describeDayOffset(1), "1 day before Day 1");
  assert.equal(describeDayOffset(10), "10 days before Day 1");
  assert.equal(describeDayOffset(112), "112 days before Day 1 (about 16 weeks)");
  assert.equal(describeDayOffset(-14), "14 days after Day 1 (about 2 weeks)");
  assert.equal(describeDayOffset(-1), "1 day after Day 1");
  assert.equal(describeDayOffset(null), "");
});
