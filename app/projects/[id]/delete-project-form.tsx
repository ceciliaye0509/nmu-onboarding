"use client";
import { useActionState, useState } from "react";
import { confirmationMatches } from "@/lib/project-deletion";
import { plural } from "@/lib/plural";
import { deleteProject } from "./actions";

export default function DeleteProjectForm({ projectId, projectName, total, completed, withNotes }: { projectId: string; projectName: string; total: number; completed: number; withNotes: number }) {
  const [typed, setTyped] = useState("");
  const [state, action, pending] = useActionState(deleteProject, {});
  return <div className="template-editor">
    <form action={action}>
      <p><strong>This permanently deletes the project and all {total} of its tasks</strong>, including {plural(completed, "completed task")} and {plural(withNotes, "task")} with notes. It cannot be undone from this app.</p>
      <p className="small muted">The location (site) is kept, because other projects can use it. If only the location is wrong, change it under Project details instead.</p>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <input type="hidden" name="projectId" value={projectId} />
      <label>Type <strong>delete</strong> to confirm <input name="confirmation" autoComplete="off" placeholder="delete" value={typed} onChange={e => setTyped(e.target.value)} /></label>
      <button className="button-danger" type="submit" disabled={pending || !confirmationMatches(typed)}>{pending ? "Deleting…" : `Delete ${projectName} and its ${plural(total, "task")}`}</button>
    </form>
  </div>;
}
