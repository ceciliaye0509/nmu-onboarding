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

export function DeleteAttachmentButton({ taskId, attachmentId, filename }: { taskId: string; attachmentId: string; filename: string }) {
  return (
    <form
      action={deleteTaskAttachment}
      style={{ display: "inline" }}
      onSubmit={(event) => {
        if (!window.confirm(`Remove “${filename}” from this task?`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="taskId" value={taskId} />
      <input type="hidden" name="attachmentId" value={attachmentId} />
      <button type="submit" className="button-secondary">Remove</button>
    </form>
  );
}
