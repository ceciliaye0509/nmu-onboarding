"use client";

import { useRef, useState } from "react";

import { attachmentProblem } from "@/lib/attachments";
import { deleteTaskAttachment, uploadTaskAttachment } from "./actions";

// Checks the file size in the browser first, so a file over 5 MB is caught
// before it is sent. The server checks everything again.
// The browser's own file button follows the browser's language, so it is
// hidden and replaced by an English "Choose file" button (the site is English only).
export function AttachmentUpload({ taskId }: { taskId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  return (
    <form
      action={uploadTaskAttachment}
      className="inline-form"
      onSubmit={(event) => {
        const file = input.current?.files?.[0];
        const found = file ? attachmentProblem(file) : "Choose a file to upload.";
        if (found) {
          event.preventDefault();
          setProblem(found);
          return;
        }
        setSending(true);
      }}
    >
      <input type="hidden" name="taskId" value={taskId} />
      <input
        ref={input}
        id={`file-${taskId}`}
        type="file"
        name="file"
        hidden
        onChange={(event) => {
          setProblem("");
          setFileName(event.target.files?.[0]?.name ?? "");
        }}
      />
      <button type="button" className="button-secondary" onClick={() => input.current?.click()}>
        Choose file
      </button>
      <span className="small" aria-live="polite">{fileName || "No file chosen"}</span>
      <button type="submit" className="button-secondary" disabled={sending}>
        {sending ? "Uploading…" : "Upload file"}
      </button>
      {problem && <p className="error" role="alert">{problem}</p>}
    </form>
  );
}

// Remove asks in the page instead of a browser pop-up: the button turns into
// "Remove this file? Yes, remove / Cancel". The server checks permission again.
export function DeleteAttachmentButton({ taskId, attachmentId, filename }: { taskId: string; attachmentId: string; filename: string }) {
  const [asking, setAsking] = useState(false);
  const [sending, setSending] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="button-danger button-small" onClick={() => setAsking(true)} aria-label={`Remove ${filename}`}>
        Remove
      </button>
    );
  }
  return (
    <form action={deleteTaskAttachment} className="confirm-inline" onSubmit={() => setSending(true)}>
      <input type="hidden" name="taskId" value={taskId} />
      <input type="hidden" name="attachmentId" value={attachmentId} />
      <span className="small" role="status">Remove this file from the task?</span>
      <button type="submit" className="button-danger button-small" disabled={sending} autoFocus>
        {sending ? "Removing…" : "Yes, remove"}
      </button>
      <button type="button" className="button-secondary button-small" disabled={sending} onClick={() => setAsking(false)}>
        Cancel
      </button>
    </form>
  );
}
