import assert from "node:assert/strict";
import { test } from "node:test";

import { projectLabel } from "./project-label.ts";

test("projectLabel uses the venue, else the stored name", () => {
  assert.equal(projectLabel({ program: "Seattle University", name: "04/12/2027 - Seattle WA - Seattle University" }), "Seattle University");
  assert.equal(projectLabel({ program: " ", name: "04/12/2027 - Seattle WA" }), "04/12/2027 - Seattle WA");
  assert.equal(projectLabel({ program: "", projectName: "Old project" }), "Old project");
  assert.equal(projectLabel({}), "No project");
});
