"use client";
import { useActionState } from "react";
import { saveProjectAsTemplate } from "./actions";

export default function SaveTemplateForm({ projectId, usable, left }: { projectId: string; usable: number; left: string[] }) {
  const [state, action, pending] = useActionState(saveProjectAsTemplate, {});
  return <details className="overdue-details">
    <summary>Save as template</summary>
    <form action={action}>
      <p>Saves this project&apos;s tasks as a new reusable profile. It appears in the Profile list when creating a project. This project is not changed.</p>
      <p className="small muted">{usable} task(s) will be saved, each with its task type, roles and how many days before Day 1 it is due. A task assigned to a person is saved with that person&apos;s role instead, because a template cannot name people. Dependencies are not copied.</p>
      {left.length > 0 && <p className="small muted">{left.length} task(s) have no due date and will be left out: {left.slice(0, 5).join("; ")}{left.length > 5 ? "…" : ""}</p>}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <input type="hidden" name="projectId" value={projectId} />
      <label>Template name<input name="name" required maxLength={120} placeholder="e.g. Summer Camp" /></label>
      <button className="button-primary" type="submit" disabled={pending || usable === 0}>{pending ? "Saving…" : "Save as template"}</button>
    </form>
  </details>;
}
