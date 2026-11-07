import assert from "node:assert/strict";
import test from "node:test";
import { editDistance, findExactSite, findSimilarSites, normalizeName, parseLocation, regionName, tidyText } from "./site-location.ts";

const sites = [
  { id: "s1", program: "Seattle University", state: "WA", city: "Seattle" },
  { id: "s2", program: "Hyde Park", state: "IL", city: "Chicago" },
  { id: "s3", program: "Loop YMCA", state: "IL", city: "Chicago" },
];

test("tidyText and normalizeName ignore spacing, case and punctuation", () => {
  assert.equal(tidyText("  Seattle   University "), "Seattle University");
  assert.equal(normalizeName("Loop  Y.M.C.A!"), "loop y m c a");
  assert.equal(normalizeName("SEATTLE university"), normalizeName("seattle  University"));
});

test("parseLocation accepts a good location and fixes state case and spacing", () => {
  const result = parseLocation({ city: " Austin ", state: "tx", venue: "  Barton   Springs Pool" });
  assert.deepEqual(result, { ok: true, value: { city: "Austin", state: "TX", venue: "Barton Springs Pool" } });
});

test("parseLocation explains what is missing or wrong", () => {
  assert.equal(parseLocation({ city: "", state: "WA", venue: "X" }).ok, false);
  assert.match((parseLocation({ city: "Seattle", state: "Washington", venue: "X" }) as { error: string }).error, /2 letters/);
  assert.match((parseLocation({ city: "Seattle", state: "W1", venue: "X" }) as { error: string }).error, /2 letters/);
  assert.match((parseLocation({ city: "Seattle", state: "WA", venue: " " }) as { error: string }).error, /venue/i);
  assert.equal(parseLocation({ city: "x".repeat(81), state: "WA", venue: "X" }).ok, false);
});

test("regionName matches the base's style", () => {
  assert.equal(regionName(" Seattle ", "wa"), "Seattle WA");
});

test("findExactSite ignores case, spaces and punctuation but not city or state", () => {
  assert.equal(findExactSite(sites, { city: "seattle", state: "WA", venue: "SEATTLE  university" })?.id, "s1");
  assert.equal(findExactSite(sites, { city: "Seattle", state: "WA", venue: "Hyde Park" }), null);
  assert.equal(findExactSite(sites, { city: "Seattle", state: "OR", venue: "Seattle University" }), null);
});

test("findSimilarSites suggests typos and shortened names in the same city only", () => {
  assert.deepEqual(findSimilarSites(sites, { city: "Chicago", state: "IL", venue: "Hyde Prak" }).map((s) => s.id), ["s2"]);
  assert.deepEqual(findSimilarSites(sites, { city: "Chicago", state: "IL", venue: "Loop" }).map((s) => s.id), ["s3"]);
  assert.deepEqual(findSimilarSites(sites, { city: "Chicago", state: "IL", venue: "Loop YMCA Downtown" }).map((s) => s.id), ["s3"]);
  assert.deepEqual(findSimilarSites(sites, { city: "Seattle", state: "WA", venue: "Hyde Prak" }), []);
  assert.deepEqual(findSimilarSites(sites, { city: "Seattle", state: "WA", venue: "Seattle University" }), []);
});

test("editDistance counts single-character edits", () => {
  assert.equal(editDistance("park", "prak"), 2);
  assert.equal(editDistance("same", "same"), 0);
  assert.equal(editDistance("", "abc"), 3);
});
