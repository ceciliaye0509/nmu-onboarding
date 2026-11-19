import "server-only";

import { createSign } from "node:crypto";

import type { CalendarEvent, ExistingEvent } from "@/lib/calendar-sync";

// Talks to the Google Calendar API as a "service account": a Google account
// for the app itself, with no person behind it. Server only: the key never
// reaches the browser. Setup: docs/google-calendar-setup.md.
//
// Two ways to reach a person's calendar (GOOGLE_CALENDAR_DELEGATION):
// - unset (default): the person shares their Google Calendar with the service
//   account's email ("Make changes to events"). Works with any Google account.
// - "true": NMU's Google Workspace admin gives the service account
//   domain-wide delegation for the Calendar scope; the app then writes to each
//   person's calendar directly and nobody has to share anything.

const SCOPE = "https://www.googleapis.com/auth/calendar.events";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://www.googleapis.com/calendar/v3";

export type ServiceAccount = { clientEmail: string; privateKey: string; delegation: boolean };

/** The service account from GOOGLE_SERVICE_ACCOUNT_JSON, or null if calendar sync is not set up. */
export function serviceAccount(): ServiceAccount | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const key = JSON.parse(raw) as { client_email?: string; private_key?: string };
    if (!key.client_email || !key.private_key) return null;
    return {
      clientEmail: key.client_email,
      privateKey: key.private_key.replace(/\\n/g, "\n"),
      delegation: process.env.GOOGLE_CALENDAR_DELEGATION === "true",
    };
  } catch {
    return null;
  }
}

export class CalendarApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

// Tokens last an hour; keep each one for 55 minutes.
const tokens = new Map<string, { token: string; expires: number }>();

/** An access token for the service account, acting as `subject` when delegation is on. */
export async function accessToken(account: ServiceAccount, subject?: string): Promise<string> {
  const key = subject || "";
  const kept = tokens.get(key);
  if (kept && kept.expires > Date.now()) return kept.token;

  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(JSON.stringify({
    iss: account.clientEmail, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600,
    ...(subject ? { sub: subject } : {}),
  }));
  const signature = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(account.privateKey, "base64url");
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claims}.${signature}` }),
    cache: "no-store",
  });
  const body = await response.json().catch(() => ({})) as { access_token?: string; error?: string; error_description?: string };
  if (!response.ok || !body.access_token) {
    const reason = body.error_description || body.error || `status ${response.status}`;
    throw new CalendarApiError(response.status, subject
      ? `Google refused to act for ${subject} (${reason}). Check domain-wide delegation in NMU's Google Workspace.`
      : `Google refused the service account key (${reason}).`);
  }
  tokens.set(key, { token: body.access_token, expires: Date.now() + 55 * 60_000 });
  return body.access_token;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function friendly(status: number, calendarId: string, detail: string): string {
  if (status === 404) return `Can't find ${calendarId}'s calendar. Has ${calendarId} shared their Google Calendar with the app yet?`;
  if (status === 403 && /rate|quota|limit/i.test(detail)) return "Google's calendar limit was reached. Wait a few minutes, then select Sync calendars now.";
  if (status === 403) return `The app may not change ${calendarId}'s calendar. Share it with "Make changes to events", not "See all event details".`;
  if (status === 401) return "Google did not accept the app's sign-in. Check GOOGLE_SERVICE_ACCOUNT_JSON.";
  return `Google Calendar returned ${status}: ${detail.slice(0, 200)}`;
}

/** One Calendar API call. Retries when Google says to slow down or has a temporary error. */
async function call(token: string, calendarId: string, method: string, path: string, body?: unknown): Promise<Response> {
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    if (response.ok || response.status === 409 || (method === "DELETE" && (response.status === 404 || response.status === 410))) return response;
    const detail = await response.text();
    const slowDown = response.status === 429 || response.status >= 500 || (response.status === 403 && /rateLimitExceeded|userRateLimitExceeded/.test(detail));
    if (slowDown && attempt < 4) {
      await sleep(1000 * 2 ** attempt + Math.random() * 500);
      continue;
    }
    throw new CalendarApiError(response.status, friendly(response.status, calendarId, detail));
  }
}

const enc = encodeURIComponent;

/** The app's own events in a calendar (only events marked with this `source`). */
export async function listAppEvents(token: string, calendarId: string, source: string): Promise<ExistingEvent[]> {
  const events: ExistingEvent[] = [];
  let pageToken = "";
  do {
    const params = new URLSearchParams({
      privateExtendedProperty: `nmuSource=${source}`,
      maxResults: "2500",
      fields: "items(id,extendedProperties/private),nextPageToken",
      ...(pageToken ? { pageToken } : {}),
    });
    const response = await call(token, calendarId, "GET", `/calendars/${enc(calendarId)}/events?${params}`);
    const body = await response.json() as { items?: { id: string; extendedProperties?: { private?: { nmuHash?: string } } }[]; nextPageToken?: string };
    for (const item of body.items || []) events.push({ id: item.id, hash: item.extendedProperties?.private?.nmuHash || "" });
    pageToken = body.nextPageToken || "";
  } while (pageToken);
  return events;
}

/** Replaces the whole event. Also brings back an event that was deleted before. */
export async function putEvent(token: string, calendarId: string, event: CalendarEvent): Promise<void> {
  await call(token, calendarId, "PUT", `/calendars/${enc(calendarId)}/events/${enc(event.id)}`, { ...event, status: "confirmed" });
}

export async function createEvent(token: string, calendarId: string, event: CalendarEvent): Promise<void> {
  const response = await call(token, calendarId, "POST", `/calendars/${enc(calendarId)}/events`, event);
  // 409: an event with this ID existed once (for example it was deleted). Reuse it.
  if (response.status === 409) await putEvent(token, calendarId, event);
}

export async function deleteEvent(token: string, calendarId: string, eventId: string): Promise<void> {
  await call(token, calendarId, "DELETE", `/calendars/${enc(calendarId)}/events/${enc(eventId)}`);
}
