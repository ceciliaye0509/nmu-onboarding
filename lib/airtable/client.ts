import "server-only";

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
): Promise<AirtableRecord[]> {
  const apiKey = requireEnv("AIRTABLE_API_KEY");
  const baseId = requireEnv("AIRTABLE_BASE_ID");
  const records: AirtableRecord[] = [];
  let offset: string | undefined;
  let first = true;

  do {
    if (!first) {
      // Airtable allows about 5 requests per second per base.
      await sleep(220);
    }
    first = false;

    const url = new URL(`https://api.airtable.com/v0/${baseId}/${tableId}`);
    url.searchParams.set("pageSize", "100");
    url.searchParams.set("returnFieldsByFieldId", "true");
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
export async function updateRecord(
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
export async function createRecords(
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
