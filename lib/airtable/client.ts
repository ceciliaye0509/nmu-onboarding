import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";

import { FIELDS, TABLES } from "./ids";

export type AirtableRecord = {
  id: string;
  fields: Record<string, unknown>;
};

type ListResponse = {
  records: AirtableRecord[];
  offset?: string;
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing ${name}. Copy .env.example to .env.local and fill in the values.`,
    );
  }
  return value;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function listAllRecords(
  tableId: string,
  fields?: readonly string[], // only these field ids (smaller answers); all fields when left out
): Promise<AirtableRecord[]> {
  const apiKey = requireEnv("AIRTABLE_API_KEY");
  const baseId = requireEnv("AIRTABLE_BASE_ID");
  const records: AirtableRecord[] = [];
  let offset: string | undefined;
  let lastStart = 0;

  do {
    // Airtable allows about 5 requests per second per base. Requests start at
    // least 210 ms apart; a page of 100 records usually takes longer than that
    // to arrive, so this rarely waits (it used to wait 220 ms after every page).
    const wait = lastStart + 210 - Date.now();
    if (wait > 0) await sleep(wait);
    lastStart = Date.now();

    const url = new URL(`https://api.airtable.com/v0/${baseId}/${tableId}`);
    url.searchParams.set("pageSize", "100");
    url.searchParams.set("returnFieldsByFieldId", "true");
    for (const field of fields || []) url.searchParams.append("fields[]", field);
    if (offset) {
      url.searchParams.set("offset", offset);
    }

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(
        `Airtable ${tableId} returned ${response.status}: ${detail.slice(0, 300)}`,
      );
    }

    const body = (await response.json()) as ListResponse;
    records.push(...body.records);
    offset = body.offset;
  } while (offset);

  return records;
}

/**
 * Reads every record with fields keyed by field NAME (not ID). Only for tables
 * whose field IDs are not in ids.ts yet (Region). Prefer listAllRecords.
 */
export async function listRecordsByName(tableId: string): Promise<AirtableRecord[]> {
  const apiKey = requireEnv("AIRTABLE_API_KEY");
  const baseId = requireEnv("AIRTABLE_BASE_ID");
  const records: AirtableRecord[] = [];
  let offset: string | undefined;
  do {
    if (offset) await sleep(220);
    const url = new URL(`https://api.airtable.com/v0/${baseId}/${tableId}`);
    url.searchParams.set("pageSize", "100");
    if (offset) url.searchParams.set("offset", offset);
    const response = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` }, cache: "no-store" });
    if (!response.ok) throw new Error(`Airtable ${tableId} returned ${response.status}: ${(await response.text()).slice(0, 300)}`);
    const body = (await response.json()) as ListResponse;
    records.push(...body.records);
    offset = body.offset;
  } while (offset);
  return records;
}

export async function getRecord(
  tableId: string,
  recordId: string,
): Promise<AirtableRecord> {
  const apiKey = requireEnv("AIRTABLE_API_KEY");
  const baseId = requireEnv("AIRTABLE_BASE_ID");
  const url = new URL(
    `https://api.airtable.com/v0/${baseId}/${tableId}/${encodeURIComponent(recordId)}`,
  );
  url.searchParams.set("returnFieldsByFieldId", "true");

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `Airtable ${tableId}/${recordId} returned ${response.status}: ${detail.slice(0, 300)}`,
    );
  }
  return (await response.json()) as AirtableRecord;
}

/**
 * Updates some fields on one record (PATCH: fields you leave out are kept).
 * Pass field IDs as keys. Use null to clear a field.
 */
async function updateRecordNow(
  tableId: string,
  recordId: string,
  fields: Record<string, unknown>,
): Promise<AirtableRecord> {
  const apiKey = requireEnv("AIRTABLE_API_KEY");
  const baseId = requireEnv("AIRTABLE_BASE_ID");
  const url = new URL(
    `https://api.airtable.com/v0/${baseId}/${tableId}/${encodeURIComponent(recordId)}`,
  );
  url.searchParams.set("returnFieldsByFieldId", "true");

  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields }),
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `Airtable update ${tableId}/${recordId} returned ${response.status}: ${detail.slice(0, 300)}`,
    );
  }
  return (await response.json()) as AirtableRecord;
}

/**
 * Creates records, at most 10 per request (Airtable's limit), waiting between
 * requests to stay under ~5 requests per second. Pass field IDs as keys.
 * Returns the created records in the same order.
 */
async function createRecordsNow(
  tableId: string,
  records: Record<string, unknown>[],
): Promise<AirtableRecord[]> {
  const apiKey = requireEnv("AIRTABLE_API_KEY");
  const baseId = requireEnv("AIRTABLE_BASE_ID");
  const url = new URL(`https://api.airtable.com/v0/${baseId}/${tableId}`);
  const created: AirtableRecord[] = [];

  for (let start = 0; start < records.length; start += 10) {
    if (start > 0) await sleep(220);
    const batch = records.slice(start, start + 10).map((fields) => ({ fields }));

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      // For POST, returnFieldsByFieldId goes in the body, not the URL.
      body: JSON.stringify({ records: batch, returnFieldsByFieldId: true }),
      cache: "no-store",
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(
        `Airtable create in ${tableId} returned ${response.status} after ${created.length} of ${records.length} records were created: ${detail.slice(0, 300)}`,
      );
    }
    const body = (await response.json()) as ListResponse;
    created.push(...body.records);
  }

  return created;
}

export function fieldIds(
  fields: Record<string, unknown>,
  fieldId: string,
): string[] {
  const value = fields[fieldId];
  if (Array.isArray(value)) return value.map((item) => String(item));
  return [];
}

export function fieldString(
  fields: Record<string, unknown>,
  fieldId: string,
): string {
  const value = fields[fieldId];
  if (value == null) return "";
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join(", ");
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}

export function fieldCount(
  fields: Record<string, unknown>,
  fieldId: string,
): number {
  const value = fields[fieldId];
  if (Array.isArray(value)) return value.length;
  return 0;
}


// Share identical table reads between a page and its layout in the same request.
// Page speed (Nov 17, Cecilia Ye): every page used to read all 7 tables from
// Airtable, about 14 requests at Airtable's limit of ~5 per second (~3 s).
// These tables change only through the app's Admin pages, so pages keep them
// for up to 5 minutes. Every write to one of them (createRecords, updateRecord,
// updateRecords, deleteRecords below) clears them at once, so changes made in
// the app show immediately. Tasks (Work) and projects (Session) are always read
// fresh. A change typed directly into Airtable in these tables can take up to
// 5 minutes to show in the app.
const REFERENCE_TABLES: ReadonlySet<string> = new Set([
  TABLES.users, TABLES.roles, TABLES.templates, TABLES.steps, TABLES.site, TABLES.region,
]);
const REFERENCE_TAG = "airtable-reference-tables";
const REFERENCE_SECONDS = 300;

const cachedReferenceRecords = unstable_cache(
  async (tableId: string) => listAllRecords(tableId),
  ["airtable-reference-tables-v1", process.env.AIRTABLE_BASE_ID || ""],
  { revalidate: REFERENCE_SECONDS, tags: [REFERENCE_TAG] },
);

// Page speed, part 2 (Dec 3, Cecilia Ye): with 514 tasks, reading Work took six
// requests on every page. Pages now keep the tasks for up to 30 seconds and read
// only the Work fields the app uses (FIELDS.work). Every write through the app
// (createRecords, updateRecord, updateRecords, deleteRecords, uploadAttachment)
// clears the kept tasks at once, so a change made in the app shows on the next
// page. A change typed directly into Airtable can take up to 30 seconds to show.
// Permission checks and writes still read Airtable directly. Projects (Session)
// are still read fresh.
const WORK_TAG = "airtable-work";
const WORK_SECONDS = 30;
const WORK_FIELDS: readonly string[] = Object.values(FIELDS.work);

// Handoff fix (Dec 5, Cecilia Ye, from Bonnie's test): after Day 1 moved on a
// new project, pages showed "0 of 0 tasks" for a few minutes, because the kept
// task list could be older than the project. The kept copy is now filed under
// the current list of projects and their Day 1 (Session is read fresh on every
// page), so creating or deleting a project, or moving a Day 1, always starts a
// fresh copy of the tasks.
const cachedWorkRecords = unstable_cache(
  async (_projects: string) => listAllRecords(TABLES.work, WORK_FIELDS),
  ["airtable-work-v2", process.env.AIRTABLE_BASE_ID || ""],
  { revalidate: WORK_SECONDS, tags: [WORK_TAG] },
);

/** "id:Day 1" for every project, so the kept tasks belong to exactly this set of projects. */
function projectsKey(sessions: AirtableRecord[]): string {
  return sessions.map((r) => `${r.id}:${String(r.fields[FIELDS.session.startDate] ?? "")}`).sort().join(",");
}

// Projects are read once per page and shared (React cache).
const pageSessions = cache((): Promise<AirtableRecord[]> => listAllRecords(TABLES.session));

/** Clears the kept copies when a write touches a kept table. */
function forgetReferenceTables(tableId: string): void {
  if (REFERENCE_TABLES.has(tableId)) revalidateTag(REFERENCE_TAG);
  if (tableId === TABLES.work) revalidateTag(WORK_TAG);
}

// For pages. Writes and permission checks call the uncached functions above,
// so they always see the latest Airtable data.
export const listPageRecords = cache(async (tableId: string): Promise<AirtableRecord[]> => {
  if (REFERENCE_TABLES.has(tableId)) return cachedReferenceRecords(tableId);
  if (tableId === TABLES.session) return pageSessions();
  if (tableId === TABLES.work) return cachedWorkRecords(projectsKey(await pageSessions()));
  return listAllRecords(tableId);
});

/** Batch updates, at most 10 per request. Callers authorize their target records first. */
async function updateRecordsNow(tableId: string, records: AirtableRecord[]): Promise<void> {
  const apiKey = requireEnv("AIRTABLE_API_KEY");
  const baseId = requireEnv("AIRTABLE_BASE_ID");
  for (let start = 0; start < records.length; start += 10) {
    if (start) await sleep(220);
    const response = await fetch(`https://api.airtable.com/v0/${baseId}/${tableId}`, {
      method: "PATCH", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ records: records.slice(start, start + 10) }), cache: "no-store",
    });
    if (!response.ok) throw new Error(`Airtable batch update failed (${response.status}). Reload before retrying; earlier batches may have saved.`);
  }
}

/**
 * Uploads one file (at most 5 MB) into an attachment field of one record, using
 * Airtable's upload API. Server only: the token never reaches the browser.
 * Callers check permissions and the file size first.
 */
export async function uploadAttachment(
  recordId: string,
  fieldId: string,
  file: { filename: string; contentType: string; bytes: ArrayBuffer },
): Promise<void> {
  const apiKey = requireEnv("AIRTABLE_API_KEY");
  const baseId = requireEnv("AIRTABLE_BASE_ID");
  const url = `https://content.airtable.com/v0/${baseId}/${encodeURIComponent(recordId)}/${fieldId}/uploadAttachment`;
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      contentType: file.contentType || "application/octet-stream",
      filename: file.filename,
      file: Buffer.from(file.bytes).toString("base64"),
    }),
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Airtable upload returned ${response.status}: ${detail.slice(0, 300)}`);
  }
  revalidateTag(WORK_TAG); // the task's files changed: pages must not show the kept copy
}

/** Permanently deletes records, at most 10 per request. Callers authorize and confirm first. */
async function deleteRecordsNow(tableId: string, ids: string[]): Promise<void> {
  const apiKey = requireEnv("AIRTABLE_API_KEY");
  const baseId = requireEnv("AIRTABLE_BASE_ID");
  for (let start = 0; start < ids.length; start += 10) {
    if (start) await sleep(220);
    const url = new URL(`https://api.airtable.com/v0/${baseId}/${tableId}`);
    for (const id of ids.slice(start, start + 10)) url.searchParams.append("records[]", id);
    const response = await fetch(url, { method: "DELETE", headers: { Authorization: `Bearer ${apiKey}` }, cache: "no-store" });
    if (!response.ok) throw new Error(`Airtable delete in ${tableId} failed (${response.status}) after ${start} of ${ids.length} records were deleted. Reload the project and try again.`);
  }
}

// The writes pages use. Each clears the kept copies of the reference tables
// (see listPageRecords) afterwards, even when Airtable stopped partway.
export async function updateRecord(tableId: string, recordId: string, fields: Record<string, unknown>): Promise<AirtableRecord> {
  try { return await updateRecordNow(tableId, recordId, fields); } finally { forgetReferenceTables(tableId); }
}

export async function createRecords(tableId: string, records: Record<string, unknown>[]): Promise<AirtableRecord[]> {
  try { return await createRecordsNow(tableId, records); } finally { forgetReferenceTables(tableId); }
}

export async function updateRecords(tableId: string, records: AirtableRecord[]): Promise<void> {
  try { await updateRecordsNow(tableId, records); } finally { forgetReferenceTables(tableId); }
}

export async function deleteRecords(tableId: string, ids: string[]): Promise<void> {
  try { await deleteRecordsNow(tableId, ids); } finally { forgetReferenceTables(tableId); }
}
