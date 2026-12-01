"use client";
import { useState, useTransition } from "react";
import { deleteSite } from "../projects/new/actions";
import { findExactSite, findSimilarSites, normalizeName, type LocationInput, type SiteLite } from "@/lib/site-location";

/**
 * City, State and Venue inputs with a visible list of existing sites.
 * Typing narrows the list; clicking a site fills all three boxes.
 * Used by Create a project and Project details.
 */
// editing (Nov 30, Cecilia Ye): on a project's own page the list of existing sites and the
// right-click delete hint stay hidden until the location is actually changed.
export default function LocationFields({ sites, defaults, askConfirm = false, editing = false }: { sites: SiteLite[]; defaults?: Partial<LocationInput>; askConfirm?: boolean; editing?: boolean }) {
  const [city, setCity] = useState(defaults?.city ?? "");
  const [state, setState] = useState(defaults?.state ?? "");
  const [venue, setVenue] = useState(defaults?.venue ?? "");
  const [list, setList] = useState(sites);
  const [menu, setMenu] = useState<{ site: SiteLite; x: number; y: number } | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, startDelete] = useTransition();

  const typed = { city, state, venue };
  const exact = venue.trim() && city.trim() && state.trim().length === 2 ? findExactSite(list, typed) : null;
  const similar = !exact && venue.trim() && city.trim() && state.trim().length === 2 ? findSimilarSites(list, typed) : [];

  const nc = normalizeName(city), nv = normalizeName(venue), ns = state.trim().toUpperCase();
  const matches = list
    .filter((s) => (!nc || normalizeName(s.city).includes(nc)) && (!ns || s.state.toUpperCase().startsWith(ns)) && (!nv || normalizeName(s.program).includes(nv)))
    .sort((a, b) => a.program.localeCompare(b.program));

  const pick = (s: SiteLite) => { setCity(s.city); setState(s.state); setVenue(s.program); };
  const confirmDelete = () => {
    if (!menu) return;
    const target = menu.site;
    startDelete(async () => {
      const result = await deleteSite(target.id);
      if (result.error) { setDeleteError(result.error); return; }
      setList((current) => current.filter((s) => s.id !== target.id));
      setDeleteError("");
      setMenu(null);
    });
  };
  const unchanged = city === (defaults?.city ?? "") && state === (defaults?.state ?? "") && venue === (defaults?.venue ?? "");
  return <div className="stacked-fields">
    <label>City
      <input name="city" className="wide" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="off" required maxLength={80} placeholder="Seattle" />
    </label>
    <label>State (2 letters)
      <input name="state" value={state} onChange={(e) => setState(e.target.value.toUpperCase())} autoComplete="off" required maxLength={2} size={4} placeholder="WA" />
    </label>
    <label>Venue or program name
      <input name="venue" className="wide" value={venue} onChange={(e) => setVenue(e.target.value)} autoComplete="off" required maxLength={80} placeholder="Seattle University" />
    </label>

    {exact && !(editing && unchanged) && <p className="small" role="status">✓ This is an existing site. It will be reused.</p>}
    {!exact && venue.trim() && city.trim() && state.trim().length === 2 && similar.length === 0 && <p className="small muted" role="status">New site. It will be added automatically.</p>}
    {similar.length > 0 && <p className="small" role="status">Did you mean {similar.map((s, i) => <span key={s.id}>{i > 0 && " or "}<button type="button" className="button-secondary button-small" onClick={() => pick(s)}>{s.program} ({s.city}, {s.state})</button></span>)}?</p>}
    {/* Show the "new site" tick as soon as a similar name is found, not only after a failed submit
        (Nov 22, Cecilia Ye, NMU dry-run feedback: a longer name like "Seattle University_Special Project" looked blocked). */}
    {(askConfirm || similar.length > 0) && !exact && <label className="small"><input type="checkbox" name="confirmNew" /> No, “{venue.trim()}” is a different site. Create it as a new site.</label>}

    {list.length > 0 && !(editing && unchanged) && <div>
      <p className="small muted">{matches.length === list.length ? "Existing sites. Click one to use it:" : matches.length ? "Matching existing sites. Click one to use it:" : "No existing site matches what you typed."}</p>
      <div className="button-row">
        {matches.slice(0, 12).map((s) => <button key={s.id} type="button" className="button-secondary button-small site-suggestion" onClick={() => pick(s)} onContextMenu={(e) => { e.preventDefault(); setDeleteError(""); setMenu({ site: s, x: e.clientX, y: e.clientY }); }} title="Click to use. Right-click to delete.">{s.program} · {s.city}, {s.state}</button>)}
      </div>
      <p className="small muted">Right-click a site to delete it. Only sites with no project and no instructors can be deleted.</p>
    </div>}
  {menu && <div role="dialog" aria-label="Delete site" className="popover" style={{ left: Math.max(8, Math.min(menu.x, window.innerWidth - 360)), top: Math.max(8, Math.min(menu.y, window.innerHeight - 220)) }}>
      <p className="small"><strong>Delete “{menu.site.program} ({menu.site.city}, {menu.site.state})”?</strong> This removes the site from Airtable and cannot be undone from this app.</p>
      {deleteError && <p className="error" role="alert">{deleteError}</p>}
      <button type="button" className="button-danger" disabled={deleting} onClick={confirmDelete}>{deleting ? "Deleting…" : "Delete site"}</button>{" "}
      <button type="button" className="button-secondary" disabled={deleting} onClick={() => { setMenu(null); setDeleteError(""); }}>Cancel</button>
    </div>}
  </div>;
}
