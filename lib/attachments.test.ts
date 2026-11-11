// Tests for task attachment rules. Run with: npm test
// Made-up files only. Nothing here calls Airtable.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  MAX_ATTACHMENT_BYTES,
  TOO_LARGE_MESSAGE,
  attachmentProblem,
  cleanFileName,
  formatFileSize,
  readAttachments,
  removalNote,
  uploadNote,
  withoutAttachment,
} from "./attachments.ts";

test("files up to the limit are accepted; larger ones point to a Drive link", () => {
  assert.equal(attachmentProblem({ name: "flyer.pdf", size: 1_200_000 }), "");
  assert.equal(attachmentProblem({ name: "big.pdf", size: MAX_ATTACHMENT_BYTES }), "");
  assert.equal(attachmentProblem({ name: "big.pdf", size: MAX_ATTACHMENT_BYTES + 1 }), TOO_LARGE_MESSAGE);
  assert.match(TOO_LARGE_MESSAGE, /Google Drive/);
});

test("the limit stays under Airtable's 5 MB and the 5 MB form limit", () => {
  assert.ok(MAX_ATTACHMENT_BYTES <= 5 * 1024 * 1024 - 100_000);
});

test("empty or missing files are refused", () => {
  assert.equal(attachmentProblem({ name: "", size: 0 }), "Choose a file to upload.");
  assert.equal(attachmentProblem({ name: "empty.txt", size: 0 }), "This file is empty.");
});

test("any file type is allowed", () => {
  for (const name of ["a.pdf", "b.docx", "c.png", "d.csv", "e.zip", "noextension"]) {
    assert.equal(attachmentProblem({ name, size: 10 }), "", name);
  }
});

test("file names keep their own text but lose folders and control characters", () => {
  assert.equal(cleanFileName("Flyer (Spanish).pdf"), "Flyer (Spanish).pdf");
  assert.equal(cleanFileName("C:\\Users\\me\\report.docx"), "report.docx");
  assert.equal(cleanFileName("../../secret.txt"), "secret.txt");
  assert.equal(cleanFileName("bad\u0000\nname.txt"), "badname.txt");
  assert.equal(cleanFileName("   "), "file");
  assert.equal(cleanFileName("x".repeat(300)).length, 200);
});

test("file sizes read naturally", () => {
  assert.equal(formatFileSize(1_234_567), "1.2 MB");
  assert.equal(formatFileSize(340_000), "340 KB");
  assert.equal(formatFileSize(1), "1 byte");
  assert.equal(formatFileSize(12), "12 bytes");
});

test("Airtable attachment objects are read safely", () => {
  const list = readAttachments([
    { id: "att1", url: "https://example.com/1", filename: "a.pdf", size: 10, type: "application/pdf" },
    { id: "att2", url: "https://example.com/2" },
    { filename: "no id" },
    null,
  ]);
  assert.deepEqual(list.map((a) => a.id), ["att1", "att2"]);
  assert.equal(list[1].filename, "file");
  assert.deepEqual(readAttachments(undefined), []);
});

test("removing one file keeps the others", () => {
  const current = readAttachments([
    { id: "att1", url: "u1", filename: "a.pdf" },
    { id: "att2", url: "u2", filename: "b.pdf" },
  ]);
  assert.deepEqual(withoutAttachment(current, "att1").map((a) => a.id), ["att2"]);
  assert.throws(() => withoutAttachment(current, "att9"), /already removed/);
});

test("uploads and removals are written to the task history", () => {
  assert.equal(uploadNote("flyer.pdf", 1_200_000), "Uploaded attachment: flyer.pdf (1.2 MB)");
  assert.equal(removalNote("flyer.pdf"), "Removed attachment: flyer.pdf");
});
