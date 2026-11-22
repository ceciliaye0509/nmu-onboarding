import "server-only";

import { createRecords, fieldString, listAllRecords, listRecordsByName } from "./client";
import { FIELDS, TABLES } from "./ids";
import {
  findExactSite,
  findSimilarSites,
  normalizeName,
  parseLocation,
  regionName,
  type LocationInput,
  type SiteLite,
} from "@/lib/site-location";

// Sites are Airtable records (Site table, with a Region link). A project's
// location is chosen by typing City + State + Venue; an existing Site is reused
// when it matches, otherwise one is created. Callers must check the user is an Admin.

// Field NAMES, because these two field IDs are not in ids.ts yet.
const REGION_NAME_FIELD = "Name"; // Region table
const SITE_REGION_FIELD = "Region"; // Site table, link to Region

export async function loadSites(): Promise<SiteLite[]> {
  const records = await listAllRecords(TABLES.site);
  return records
    .map((r) => ({
      id: r.id,
      program: fieldString(r.fields, FIELDS.site.programName),
      state: fieldString(r.fields, FIELDS.site.state),
      city: fieldString(r.fields, FIELDS.site.city),
    }))
    .filter((s) => s.program);
}

const label = (s: SiteLite) => `${s.program} (${s.city}, ${s.state})`;

/**
 * Finds the Site for this location, or creates it (and its Region if needed).
 * If a similar Site exists in the same city and the person has not confirmed,
 * throws a "Did you mean…?" error and creates nothing.
 */
export async function resolveSite(
  raw: LocationInput,
  confirmNew: boolean,
): Promise<{ siteId: string; created: boolean }> {
  const parsed = parseLocation(raw);
  if (!parsed.ok) throw new Error(parsed.error);
  const loc = parsed.value;

  const sites = await loadSites();
  const exact = findExactSite(sites, loc);
  if (exact) return { siteId: exact.id, created: false };

  const similar = findSimilarSites(sites, loc);
  if (similar.length > 0 && !confirmNew) {
    throw new Error(
      `Did you mean ${similar.map(label).join(" or ")}? Click it to use that site, or tick “No, … is a different site” to create “${loc.venue}” as a new site. Nothing was created.`,
    );
  }

  const wanted = normalizeName(regionName(loc.city, loc.state));
  const regions = await listRecordsByName(TABLES.region);
  let regionId = regions.find((r) => normalizeName(String(r.fields[REGION_NAME_FIELD] ?? "")) === wanted)?.id;
  if (!regionId) {
    const [region] = await createRecords(TABLES.region, [{ [REGION_NAME_FIELD]: regionName(loc.city, loc.state) }]);
    regionId = region.id;
  }

  const [site] = await createRecords(TABLES.site, [
    {
      [FIELDS.site.programName]: loc.venue,
      [FIELDS.site.state]: loc.state,
      [FIELDS.site.city]: loc.city,
      [SITE_REGION_FIELD]: [regionId],
    },
  ]);
  return { siteId: site.id, created: true };
}
