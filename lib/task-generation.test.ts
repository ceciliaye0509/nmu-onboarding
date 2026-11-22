// Tests for the Stage 2 task generation rules. Run with: npm test
// These use made-up records only. They never call Airtable.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  NEW_SESSION_DURATION_DAYS,
  NEW_SESSION_STATUS,
  findSameProject,
  isRealDate,
  pickSteps,
  planMissingTasks,
  stepsWithoutDays,
  type SessionInfo,
  type StepInfo,
  type WorkInfo,
} from "./task-generation.ts";

const steps: StepInfo[] = [
  { id: "stepA", name: "Reach out to partner contacts", days: 112, roleIds: ["rolePM"] },
  { id: "stepB", name: "Send the day-one email", days: 0, roleIds: ["rolePM"] },
  { id: "stepC", name: "Text families after day one", days: -1, roleIds: ["rolePA"] },
  { id: "stepD", name: "Draft the post-program report", days: -19, roleIds: ["roleMD", "rolePM", "roleOD", "rolePA"] },
  { id: "stepE", name: "Reconnect with the host coach", days: -61, roleIds: ["rolePM"] },
];

const sessions: SessionInfo[] = [
  { id: "sessionOld", startDate: "2026-09-17", siteIds: ["siteSU"], templateIds: ["tplNon"] },
  { id: "sessionTest", startDate: "2027-02-26", siteIds: ["siteSU"], templateIds: ["tplNon"] },
];

function fullSetOfWork(sessionId: string): WorkInfo[] {
  return steps.map((s) => ({ id: `${sessionId}-${s.id}`, sessionIds: [sessionId], stepIds: [s.id] }));
}

test("new Session defaults are Duration 5 and Status Not started", () => {
  assert.equal(NEW_SESSION_DURATION_DAYS, 5);
  assert.equal(NEW_SESSION_STATUS, "Not started");
});

test("isRealDate accepts real YYYY-MM-DD dates only", () => {
  assert.equal(isRealDate("2026-09-17"), true);
  assert.equal(isRealDate("2028-02-29"), true); // leap year
  assert.equal(isRealDate("2027-02-29"), false); // not a leap year
  assert.equal(isRealDate("2026-02-30"), false);
  assert.equal(isRealDate("2026-9-17"), false);
  assert.equal(isRealDate("09/17/2026"), false);
  assert.equal(isRealDate(""), false);
});

test("same Site + Template + Day 1 finds the existing project", () => {
  const match = findSameProject(sessions, { siteId: "siteSU", templateId: "tplNon", startDate: "2027-02-26" });
  assert.deepEqual(match.map((s) => s.id), ["sessionTest"]);
});

test("a different Site, Template or Day 1 is a different project", () => {
  assert.equal(findSameProject(sessions, { siteId: "siteOther", templateId: "tplNon", startDate: "2027-02-26" }).length, 0);
  assert.equal(findSameProject(sessions, { siteId: "siteSU", templateId: "tplY", startDate: "2027-02-26" }).length, 0);
  assert.equal(findSameProject(sessions, { siteId: "siteSU", templateId: "tplNon", startDate: "2027-02-27" }).length, 0);
});

test("a new project gets one task per Step, with roles and saved due dates", () => {
  const plan = planMissingTasks("sessionNew", "2026-09-17", steps, []);
  assert.equal(plan.alreadyPresent, 0);
  assert.deepEqual(plan.duplicateStepIds, []);
  assert.deepEqual(plan.toCreate, [
    { stepId: "stepA", roleIds: ["rolePM"], dueDate: "2026-05-28" }, // 112 days before Day 1
    { stepId: "stepB", roleIds: ["rolePM"], dueDate: "2026-09-17" }, // Days 0 = Day 1
    { stepId: "stepC", roleIds: ["rolePA"], dueDate: "2026-09-18" }, // Days -1 = the day after Day 1
    { stepId: "stepD", roleIds: ["roleMD", "rolePM", "roleOD", "rolePA"], dueDate: "2026-10-06" },
    { stepId: "stepE", roleIds: ["rolePM"], dueDate: "2026-11-17" }, // 61 days after Day 1
  ]);
});

test("due dates cross months, years and leap days correctly", () => {
  const plan = planMissingTasks("s", "2027-02-26", [{ id: "x", name: "x", days: 112, roleIds: [] }], []);
  assert.equal(plan.toCreate[0].dueDate, "2026-11-06"); // crosses into the previous year
  const leap = planMissingTasks("s", "2028-03-01", [{ id: "y", name: "y", days: 1, roleIds: [] }], []);
  assert.equal(leap.toCreate[0].dueDate, "2028-02-29");
});

test("all of a Step's roles are copied, and changing the Step later does not change the plan", () => {
  const step: StepInfo = { id: "s1", name: "s1", days: 7, roleIds: ["r1", "r2"] };
  const plan = planMissingTasks("s", "2026-09-17", [step], []);
  step.roleIds.push("r3");
  assert.deepEqual(plan.toCreate[0].roleIds, ["r1", "r2"]);
});

test("new tasks copy the template task type independently of later step edits", () => {
  const step: StepInfo = { id: "s1", name: "Ship supplies", days: 7, roleIds: [], category: "Shipping" };
  const plan = planMissingTasks("s", "2026-11-20", [step], []);
  step.category = "Materials";
  assert.equal(plan.toCreate[0].category, "Shipping");
});

test("submitting the same project again creates nothing", () => {
  const plan = planMissingTasks("sessionTest", "2027-02-26", steps, fullSetOfWork("sessionTest"));
  assert.equal(plan.toCreate.length, 0);
  assert.equal(plan.alreadyPresent, steps.length);
});

test("a half-finished project only gets its missing tasks", () => {
  const someWork = fullSetOfWork("sessionHalf").slice(0, 2); // stepA and stepB exist
  const plan = planMissingTasks("sessionHalf", "2026-09-17", steps, someWork);
  assert.deepEqual(plan.toCreate.map((t) => t.stepId), ["stepC", "stepD", "stepE"]);
  assert.equal(plan.alreadyPresent, 2);
});

test("tasks in other projects are ignored", () => {
  const otherProjects = [...fullSetOfWork("sessionOld"), ...fullSetOfWork("sessionTest")];
  const plan = planMissingTasks("sessionNew", "2026-09-17", steps, otherProjects);
  assert.equal(plan.toCreate.length, steps.length);
  assert.equal(plan.alreadyPresent, 0);
});

test("a Step with two tasks in the same Session is reported as a duplicate", () => {
  const works = [...fullSetOfWork("sessionDup"), { id: "extra", sessionIds: ["sessionDup"], stepIds: ["stepB"] }];
  const plan = planMissingTasks("sessionDup", "2026-09-17", steps, works);
  assert.deepEqual(plan.duplicateStepIds, ["stepB"]);
});

test("Steps without a Days value are found before anything is planned", () => {
  const broken: StepInfo[] = [
    { id: "ok", name: "ok", days: 7, roleIds: [] },
    { id: "missing", name: "missing", days: null, roleIds: [] },
  ];
  assert.deepEqual(stepsWithoutDays(broken).map((s) => s.id), ["missing"]);
  assert.deepEqual(stepsWithoutDays(steps), []);
});

test("pickSteps keeps the profile order and only the chosen steps", () => {
  assert.deepEqual(pickSteps(steps, ["stepC", "stepA"]).map((s) => s.id), ["stepA", "stepC"]);
  assert.deepEqual(pickSteps(steps, []), []);
});

test("pickSteps rejects a step that is not in the profile", () => {
  assert.throws(() => pickSteps(steps, ["stepA", "stepZ"]), /not part of this task template/);
});

test("a project without a profile only matches projects without a profile", () => {
  const withNone: SessionInfo[] = [
    { id: "s1", startDate: "2027-03-01", siteIds: ["siteSU"], templateIds: [] },
    { id: "s2", startDate: "2027-03-01", siteIds: ["siteSU"], templateIds: ["tplNon"] },
  ];
  const found = findSameProject(withNone, { siteId: "siteSU", templateId: "", startDate: "2027-03-01" });
  assert.deepEqual(found.map((s) => s.id), ["s1"]);
});
