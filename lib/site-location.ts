// Pure rules for a project's location (Site). No Airtable calls here.
// A location is City + State (2 letters) + Venue (stored as the Site's Program Name).

export type LocationInput = { city: string; state: string; venue: string };
export type SiteLite = { id: string; program: string; state: string; city: string };

const MAX_LENGTH = 80;

/** Trims and collapses repeated spaces. Keeps the person's capitalization. */
export function tidyText(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

/** For comparing names: ignores case, spaces and punctuation. */
export function normalizeName(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function parseLocation(raw: LocationInput):
  | { ok: true; value: LocationInput }
  | { ok: false; error: string } {
  const city = tidyText(raw.city);
  const venue = tidyText(raw.venue);
  const state = tidyText(raw.state).toUpperCase();
  if (!city) return { ok: false, error: "Enter a city." };
  if (!/^[A-Z]{2}$/.test(state)) return { ok: false, error: "Enter the state as 2 letters, for example WA." };
  if (!venue) return { ok: false, error: "Enter the venue or program name, for example Seattle University." };
  if (city.length > MAX_LENGTH || venue.length > MAX_LENGTH) {
    return { ok: false, error: `City and venue must be ${MAX_LENGTH} characters or fewer.` };
  }
  return { ok: true, value: { city, state, venue } };
}

/** The Region record name, in the same style the base already uses: "Seattle WA". */
export function regionName(city: string, state: string): string {
  return `${tidyText(city)} ${tidyText(state).toUpperCase()}`;
}

function sameCityState(site: SiteLite, loc: LocationInput): boolean {
  return normalizeName(site.city) === normalizeName(loc.city) &&
    site.state.trim().toUpperCase() === loc.state.trim().toUpperCase();
}

/** An existing Site with the same city, state and venue (ignoring case, spaces, punctuation). */
export function findExactSite(sites: SiteLite[], loc: LocationInput): SiteLite | null {
  const venue = normalizeName(loc.venue);
  return sites.find((s) => sameCityState(s, loc) && normalizeName(s.program) === venue) ?? null;
}

export function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
}

/**
 * Sites in the same city and state whose venue looks like a typo or a shortened
 * form of this one. Used to ask "did you mean…?" before creating a new Site.
 */
export function findSimilarSites(sites: SiteLite[], loc: LocationInput): SiteLite[] {
  const venue = normalizeName(loc.venue);
  return sites.filter((s) => {
    if (!sameCityState(s, loc)) return false;
    const other = normalizeName(s.program);
    if (other === venue) return false;
    const contained = Math.min(other.length, venue.length) >= 4 && (other.includes(venue) || venue.includes(other));
    return contained || editDistance(other, venue) <= 2;
  });
}
