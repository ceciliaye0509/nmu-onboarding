"use client";
import { useActionState, useState } from "react";
import { confirmationMatches } from "@/lib/project-deletion";
import { deleteProject } from "./actions";

export default function DeleteProjectForm({ projectId, projectName, total, completed, withNotes }: { projectId: string; projectName: string; total: number; completed: number; withNotes: number }) {
  const [typed, setTyped] = useState("");
  const [state, action, pending] = useActionState(deleteProject, {});
  return <details className="overdue-details">
    <summary>Delete this project</summary>
    <form action={action}>
      <p><strong>This permanently deletes the project and all {total} of its tasks</strong>, including {completed} completed task(s) and {withNotes} task(s) with notes. It cannot be undone from this app.</p>
      <p className="small muted">The location (site) is kept, because other projects can use it. If only the location is wrong, use Edit location instead.</p>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <input type="hidden" name="projectId" value={projectId} />
      <label>Type the project name to confirm<input name="confirmation" autoComplete="off" placeholder={projectName} value={typed} onChange={e => setTyped(e.target.value)} /></label>
      <button className="button-secondary" type="submit" disabled={pending || !confirmationMatches(projectName, typed)}>{pending ? "Deleting…" : "Delete project and its tasks"}</button>
    </form>
  </details>;
}
