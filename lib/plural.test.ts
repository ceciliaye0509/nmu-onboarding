import assert from "node:assert/strict";
import { test } from "node:test";

import { plural } from "./plural.ts";

test("plural uses the singular only for exactly one", () => {
  assert.equal(plural(1, "task"), "1 task");
  assert.equal(plural(0, "task"), "0 tasks");
  assert.equal(plural(3, "task"), "3 tasks");
});

test("plural takes an irregular plural", () => {
  assert.equal(plural(1, "person", "people"), "1 person");
  assert.equal(plural(2, "person", "people"), "2 people");
});
