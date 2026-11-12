// Task attachments (Work → Attachments). Rules only; no Airtable calls here,
// so `npm test` can check them (see attachments.test.ts).
//
// Decided Nov 2026 (Yurun): anyone who may edit a task can upload or remove
// files; everyone who can see the task can download them. Any file type.
// No limit on the number of files. Uploads and removals are added to Notes.

/**
 * Largest file the app uploads straight to Airtable. Airtable's upload API
 * accepts up to 5 MB; 5,000,000 bytes stays safely under that and under the
 * app's 5 MB form limit (next.config.ts) once the form's other fields are added.
 */
export const MAX_ATTACHMENT_BYTES = 5_000_000;

export const TOO_LARGE_MESSAGE =
  "This file is larger than 5 MB. Upload it to Google Drive and paste the link in the Link field instead.";

/** "1.2 MB", "340 KB", "12 bytes". */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${bytes} byte${bytes === 1 ? "" : "s"}`;
}

/** Keeps the file's own name, minus folders and control characters. */
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200);
  return cleaned || "file";
}

/** Why this file cannot be uploaded, or "" if it can. */
export function attachmentProblem(file: { name: string; size: number }): string {
  if (!file.name && !file.size) return "Choose a file to upload.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_ATTACHMENT_BYTES) return TOO_LARGE_MESSAGE;
  return "";
}

export type Attachment = { id: string; filename: string; size: number; type: string; url: string };

/** Reads Airtable's attachment objects, skipping anything malformed. */
export function readAttachments(value: unknown): Attachment[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const a = item as Record<string, unknown>;
    if (typeof a.id !== "string" || typeof a.url !== "string") return [];
    return [{
      id: a.id,
      url: a.url,
      filename: typeof a.filename === "string" ? a.filename : "file",
      size: typeof a.size === "number" ? a.size : 0,
      type: typeof a.type === "string" ? a.type : "",
    }];
  });
}

/** The attachments to keep after removing one. Throws if it is no longer there. */
export function withoutAttachment(current: Attachment[], attachmentId: string): Attachment[] {
  if (!current.some((a) => a.id === attachmentId)) {
    throw new Error("That file was already removed. Reload the page.");
  }
  return current.filter((a) => a.id !== attachmentId);
}

/** The line added to Notes. */
export function uploadNote(filename: string, size: number): string {
  return `Uploaded attachment: ${filename} (${formatFileSize(size)})`;
}

export function removalNote(filename: string): string {
  return `Removed attachment: ${filename}`;
}
