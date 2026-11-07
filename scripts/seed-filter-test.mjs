// Creates TEST projects in different states and cities so the filters can be checked.
//   node scripts/seed-filter-test.mjs            -> shows the plan only, writes nothing
//   node scripts/seed-filter-test.mjs --yes      -> creates the test data
//   node scripts/seed-filter-test.mjs --cleanup --yes -> deletes everything this script made
// Every test site is named "TEST ...", so cleanup only touches those. Run it in the
// project folder. It reads AIRTABLE_API_KEY and AIRTABLE_BASE_ID from .env.local and
// never prints them. It writes to the development base only.
import { readFileSync } from "node:fs";

const env = {};
for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const KEY = env.AIRTABLE_API_KEY, BASE = env.AIRTABLE_BASE_ID;
if (!KEY || !BASE) throw new Error("AIRTABLE_API_KEY or AIRTABLE_BASE_ID is missing in .env.local");
const YES = process.argv.includes("--yes"), CLEANUP = process.argv.includes("--cleanup");

const T = { session: "tblHuAl8KOoSn2riB", work: "tbl4n4JDieWgeBefL", steps: "tblTfzH1D0gFlIIMj", templates: "tblVHwcBWYY6dq6T4", site: "tblDwIILZBnIfCeOI", region: "tblWFwS06v5MU7soB" };
const F = {
  session: { startDate: "fldC9GdZKNI8hM4Wk", site: "fld2VYwvInb8CZ5IL", template: "fldbsR0dopdseK77l", duration: "fld675KFODY3emHPc", status: "fldbgzNr0iISIxc3P" },
  work: { steps: "fldUcSXknZFtR4G78", session: "fldfubYtA3Xl5OR3Q", dueSaved: "fldTxv8123Y5KJJaY", completed: "fldkrn8hRTAGdJ39r", roles: "fldzZaidk4Emf5ljP", category: "fldtFPi45BFLg56wP" },
  steps: { name: "fldTJn2vK3znSt5eL", days: "fldm7SX2GU0BWCnR6", roles: "fldWasJaxOcvQRtBy", category: "fldd8ysEzXyTvohTn" },
  templates: { name: "fldHh4EUnhHvYP3e3" },
  site: { program: "fldzbm42Bk42ybQbd", state: "fldj1dZkitpQG7AhI", city: "fldNJOn8oS7O9gBkp" },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(method, path, body) {
  const res = await fetch(`https://api.airtable.com/v0/${BASE}/${path}`, { method, headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json();
  if (!res.ok) throw new Error(`Airtable ${res.status}: ${JSON.stringify(json).slice(0, 300)}`);
  return json;
}
async function listAll(table, byId = true) {
  const out = []; let offset = "";
  do { const j = await api("GET", `${table}?pageSize=100${byId ? "&returnFieldsByFieldId=true" : ""}${offset ? `&offset=${offset}` : ""}`); out.push(...j.records); offset = j.offset || ""; await sleep(220); } while (offset);
  return out;
}
async function create(table, rows) {
  const out = [];
  for (let i = 0; i < rows.length; i += 10) { if (i) await sleep(220); const j = await api("POST", table, { records: rows.slice(i, i + 10).map((fields) => ({ fields })) }); out.push(...j.records); }
  return out;
}
async function remove(table, ids) {
  for (let i = 0; i < ids.length; i += 10) { if (i) await sleep(220); await api("DELETE", `${table}?${ids.slice(i, i + 10).map((id) => `records[]=${id}`).join("&")}`); }
}
const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
// Small repeatable "random" so every run makes the same picks.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const PLACES = [
  { city: "Austin", state: "TX", venue: "TEST Austin Rec Center", start: "2027-01-18" },
  { city: "Denver", state: "CO", venue: "TEST Denver YMCA", start: "2027-02-22" },
  { city: "Portland", state: "OR", venue: "TEST Portland Aquatic Center", start: "2027-03-29" },
  { city: "Atlanta", state: "GA", venue: "TEST Atlanta Community Pool", start: "2027-04-26" },
  { city: "Miami", state: "FL", venue: "TEST Miami Beach Pool", start: "2027-05-24" },
  { city: "Boston", state: "MA", venue: "TEST Boston Youth Center", start: "2027-06-21" },
  { city: "Phoenix", state: "AZ", venue: "TEST Phoenix Swim Club", start: "2027-07-19" },
  { city: "Chicago", state: "IL", venue: "TEST Chicago Lakefront Pool", start: "2027-08-16" },
  { city: "Seattle", state: "WA", venue: "TEST Seattle Northgate Pool", start: "2027-09-13" },
];
const TASKS_PER_PROJECT = 14;

const sites = (await listAll(T.site)).filter((r) => String(r.fields[F.site.program] || "").startsWith("TEST "));
if (CLEANUP) {
  const siteIds = new Set(sites.map((s) => s.id));
  const sessions = (await listAll(T.session)).filter((r) => (r.fields[F.session.site] || []).some((id) => siteIds.has(id)));
  const sessionIds = new Set(sessions.map((s) => s.id));
  const work = (await listAll(T.work)).filter((r) => (r.fields[F.work.session] || []).some((id) => sessionIds.has(id)));
  console.log(`Cleanup would delete ${work.length} tasks, ${sessions.length} projects and ${sites.length} sites (all named TEST ...).`);
  if (!YES) { console.log("Nothing deleted. Add --yes to do it."); process.exit(0); }
  await remove(T.work, work.map((r) => r.id)); await remove(T.session, sessions.map((r) => r.id)); await remove(T.site, sites.map((r) => r.id));
  console.log("Done. Regions were kept."); process.exit(0);
}

if (sites.length) { console.log(`There are already ${sites.length} TEST sites. Run with --cleanup --yes first so you do not get duplicates.`); process.exit(1); }
const template = (await listAll(T.templates)).find((r) => String(r.fields[F.templates.name]) === "NonYMCA");
if (!template) throw new Error("The NonYMCA template was not found.");
const steps = (await listAll(T.steps)).filter((r) => (r.fields["Template"] || r.fields["fldNqTUaWMNzORpkv"] || []).includes(template.id) && typeof r.fields[F.steps.days] === "number");
if (steps.length < TASKS_PER_PROJECT) throw new Error("Not enough NonYMCA steps with a Days value.");
console.log(`Plan: ${PLACES.length} TEST projects in ${new Set(PLACES.map((p) => p.state)).size} states, ${TASKS_PER_PROJECT} tasks each (${PLACES.length * TASKS_PER_PROJECT} total), Day 1 from ${PLACES[0].start} to ${PLACES.at(-1).start}.`);
if (!YES) { console.log("Nothing written. Add --yes to create them."); process.exit(0); }

const regions = await listAll(T.region, false);
const regionByName = new Map(regions.map((r) => [String(r.fields["Name"] || ""), r.id]));
for (const p of PLACES) {
  const rname = `${p.city} ${p.state}`;
  let regionId = regionByName.get(rname);
  if (!regionId) { [{ id: regionId }] = await create(T.region, [{ Name: rname }]); regionByName.set(rname, regionId); }
  const [site] = await create(T.site, [{ [F.site.program]: p.venue, [F.site.state]: p.state, [F.site.city]: p.city, Region: [regionId] }]);
  const [session] = await create(T.session, [{ [F.session.startDate]: p.start, [F.session.site]: [site.id], [F.session.template]: [template.id], [F.session.duration]: 5, [F.session.status]: "Not started" }]);
  const picked = [...steps].sort(() => rnd() - 0.5).slice(0, TASKS_PER_PROJECT);
  await create(T.work, picked.map((s) => {
    const due = addDays(p.start, -s.fields[F.steps.days]);
    const done = rnd() < 0.25;
    return { [F.work.steps]: [s.id], [F.work.session]: [session.id], [F.work.roles]: s.fields[F.steps.roles] || [], [F.work.dueSaved]: due, [F.work.category]: s.fields[F.steps.category] || "", ...(done ? { [F.work.completed]: due } : {}) };
  }));
  console.log(`Created ${p.venue} (${p.city}, ${p.state}) with ${picked.length} tasks.`);
}
console.log("Done. To remove everything: node scripts/seed-filter-test.mjs --cleanup --yes");
