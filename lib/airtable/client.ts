import "server-only";

type AirtableRecord = {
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
