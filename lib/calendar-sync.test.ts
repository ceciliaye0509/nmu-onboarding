// Tests for the automatic Google Calendar sync rules. Made-up records only.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  REMINDER_MINUTES,
  buildEvent,
  diffCalendar,
  eventIdFor,
  planCalendars,
  sourceTag,
  usersMissingEmail,
  type SyncTask,
  type SyncUser,
} from "./calendar-sync.ts";

const options = { source: sourceTag("appTEST0000000000"), appUrl: "https://example.netlify.app/" };

const pm: SyncUser = { id: "recUSERPM000000001", name: "Pat Manager", email: "Pat@Example.org", userType: "Admin", roleIds: ["recROLEPM000000001"], active: true };
const writer: SyncUser = { id: "recUSERGW000000001", name: "Gwen Writer", email: "gwen@example.org", userType: "Staff", roleIds: ["recROLEGW000000001"], active: true };
const noEmail: SyncUser = { id: "recUSERNE000000001", name: "Nora Noemail", email: "", userType: "Staff", roleIds: [], active: true };

function task(overrides: Partial<SyncTask> = {}): SyncTask {
  return {
    id: "recTASK00000000001", name: "Send the host the insurance paperwork", dueDate: "2027-02-28",
    completedDate: "", projectName: "02/26/2027 - Seattle WA - Test Site", program: "Test Pool",
    city: "Seattle", state: "WA", projectId: "recPROJ00000000001",
    ownerIds: [pm.id], assignedRoleIds: [], assignedUserTypes: [], ...overrides,
  };
}

test("an event is an all-day event on the due date that links back to the task", () => {
  const event = buildEvent(task(), options);
  assert.deepEqual(event.start, { date: "2027-02-28" });
  assert.deepEqual(event.end, { date: "2027-03-01" });
  assert.equal(event.summary, "NMU: Send the host the insurance paperwork");
  assert.match(event.description, /Project: 02\/26\/2027 - Seattle WA - Test Site/);
  assert.match(event.description, /Location: Test Pool · Seattle, WA/);
  assert.match(event.description, /Open the task: https:\/\/example\.netlify\.app\/tasks\/recTASK00000000001/);
  assert.equal(event.transparency, "transparent");
});

test("event IDs are stable, use only characters Google allows, and differ between bases", () => {
  const id = eventIdFor(options.source, "recTASK00000000001");
  assert.equal(id, eventIdFor(options.source, "recTASK00000000001"));
  assert.match(id, /^[0-9a-v]{5,1024}$/);
  assert.notEqual(id, eventIdFor(sourceTag("appOTHER000000000"), "recTASK00000000001"));
});

test("a done task keeps its event, with a check mark and a new fingerprint", () => {
  const open = buildEvent(task(), options);
  const done = buildEvent(task({ completedDate: "2027-02-20" }), options);
  assert.equal(done.summary, "✓ NMU: Send the host the insurance paperwork");
  assert.match(done.description, /Done on 2027-02-20/);
  assert.equal(done.id, open.id);
  assert.notEqual(done.extendedProperties.private.nmuHash, open.extendedProperties.private.nmuHash);
});

test("each person gets the tasks assigned to them by owner, role or user type", () => {
  const tasks = [
    task({ id: "recTASK00000000001", ownerIds: [pm.id] }),
    task({ id: "recTASK00000000002", ownerIds: [], assignedRoleIds: ["recROLEGW000000001"] }),
    task({ id: "recTASK00000000003", ownerIds: [], assignedUserTypes: ["Staff"] }),
    task({ id: "recTASK00000000004", ownerIds: [pm.id], dueDate: "" }), // no due date: not on a calendar
  ];
  const plans = planCalendars([pm, writer, noEmail], tasks, options);
  assert.deepEqual(plans.map((p) => p.calendarId), ["gwen@example.org", "pat@example.org"]);
  const gwen = plans.find((p) => p.calendarId === "gwen@example.org")!;
  const pat = plans.find((p) => p.calendarId === "pat@example.org")!;
  assert.deepEqual(gwen.events.map((e) => e.extendedProperties.private.nmuTask).sort(), ["recTASK00000000002", "recTASK00000000003"]);
  assert.deepEqual(pat.events.map((e) => e.extendedProperties.private.nmuTask), ["recTASK00000000001"]);
});

test("an inactive person keeps a plan with no events, so their old events are removed", () => {
  const plans = planCalendars([{ ...writer, active: false }], [task({ ownerIds: [writer.id] })], options);
  assert.equal(plans.length, 1);
  assert.deepEqual(plans[0].events, []);
});

test("two users with the same email share one calendar without duplicate events", () => {
  const twin: SyncUser = { ...writer, id: "recUSERGW000000002", name: "Gwen (second record)" };
  const plans = planCalendars([writer, twin], [task({ ownerIds: [writer.id, twin.id] })], options);
  assert.equal(plans.length, 1);
  assert.equal(plans[0].events.length, 1);
  assert.deepEqual(plans[0].people, ["Gwen Writer", "Gwen (second record)"]);
});

test("the diff creates missing events, updates changed ones and removes old ones", () => {
  const keep = buildEvent(task({ id: "recTASK00000000001" }), options);
  const moved = buildEvent(task({ id: "recTASK00000000002", dueDate: "2027-03-05" }), options);
  const added = buildEvent(task({ id: "recTASK00000000003" }), options);
  const existing = [
    { id: keep.id, hash: keep.extendedProperties.private.nmuHash },
    { id: moved.id, hash: "old-fingerprint" },
    { id: "nmuremovedtask", hash: "whatever" },
  ];
  const changes = diffCalendar([keep, moved, added], existing);
  assert.deepEqual(changes.create.map((e) => e.id), [added.id]);
  assert.deepEqual(changes.update.map((e) => e.id), [moved.id]);
  assert.deepEqual(changes.remove, ["nmuremovedtask"]);
  assert.equal(changes.unchanged, 1);
});

test("people who have dated tasks but no email are listed so an Admin can add one", () => {
  const missing = usersMissingEmail([pm, noEmail], [task({ ownerIds: [noEmail.id] })]);
  assert.deepEqual(missing.map((u) => u.name), ["Nora Noemail"]);
});

test("open tasks get two email reminders: 9 AM seven days before, and the due date", () => {
  const event = buildEvent(task(), options);
  assert.deepEqual(REMINDER_MINUTES, [9540, 0]);
  assert.deepEqual(event.reminders, {
    useDefault: false,
    overrides: [{ method: "email", minutes: 9540 }, { method: "email", minutes: 0 }],
  });
  // 9,540 minutes before 12 AM on Feb 28 is 9 AM on Feb 21.
  assert.equal(7 * 24 * 60 - REMINDER_MINUTES[0], 9 * 60);
});

test("done tasks have no reminders", () => {
  assert.deepEqual(buildEvent(task({ completedDate: "2027-02-20" }), options).reminders, { useDefault: false, overrides: [] });
});
