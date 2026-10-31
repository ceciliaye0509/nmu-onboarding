import "server-only";

export type AirtableRecord = {
  id: string;
  fields: Record<string, unknown>;
};

type ListResponse = {
  records: AirtableRecord[];
  offset?: string;
};

type CreateResponse = {
  records: AirtableRecord[];
};

type RecordInput = {
  fields: Record<string, unknown>;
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

let requestQueue: Promise<void> = Promise.resolve();
let lastRequestAt = 0;

async function waitForAirtableRateLimit(): Promise<void> {
  const previous = requestQueue;
  let release: () => void = () => {};
  requestQueue = new Promise<void>((resolve) => {
    release = resolve;
  });

  await previous;
  const delay = Math.max(0, 225 - (Date.now() - lastRequestAt));
  if (delay > 0) await sleep(delay);
  lastRequestAt = Date.now();
  release();
}

async function airtableRequest(
  tableId: string,
  init: RequestInit = {},
  query?: URLSearchParams,
): Promise<Response> {
  const apiKey = requireEnv("AIRTABLE_API_KEY");
  const baseId = requireEnv("AIRTABLE_BASE_ID");
  const url = new URL(`https://api.airtable.com/v0/${baseId}/${tableId}`);
  url.searchParams.set("returnFieldsByFieldId", "true");
  query?.forEach((value, key) => url.searchParams.set(key, value));

  await waitForAirtableRateLimit();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${apiKey}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `Airtable ${tableId} returned ${response.status}: ${detail.slice(0, 300)}`,
    );
  }

  return response;
}

export async function listAllRecords(
  tableId: string,
): Promise<AirtableRecord[]> {
  const records: AirtableRecord[] = [];
  let offset: string | undefined;

  do {
    const query = new URLSearchParams({ pageSize: "100" });
    if (offset) {
      query.set("offset", offset);
    }
    const response = await airtableRequest(tableId, {}, query);
    const body = (await response.json()) as ListResponse;
    records.push(...body.records);
    offset = body.offset;
  } while (offset);

  return records;
}

export async function createRecords(
  tableId: string,
  inputs: RecordInput[],
): Promise<AirtableRecord[]> {
  const created: AirtableRecord[] = [];

  for (let index = 0; index < inputs.length; index += 10) {
    if (index > 0) await sleep(225);
    const batch = inputs.slice(index, index + 10);
    const response = await airtableRequest(tableId, {
      method: "POST",
      body: JSON.stringify({ records: batch }),
    });
    const body = (await response.json()) as CreateResponse;
    created.push(...body.records);
  }

  return created;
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
