"use client";
import { useActionState, useState } from "react";
import { deleteTask } from "./actions";

// Admin only. Opens from "Delete this task", then asks for a tick before the
// button works, so a task is not deleted by one stray click.
export default function DeleteTaskForm({ taskId, taskName }: { taskId: string; taskName: string }) {
  const [state, action, pending] = useActionState(deleteTask, {});
  const [sure, setSure] = useState(false);
  return <details className="overdue-details"><summary>Delete this task</summary>
    <form action={action}>
      <p className="muted">Removes this one task from the project, with its notes and files. The template and the project's other tasks stay. This cannot be undone.</p>
      {state.error && <p role="alert" className="error">{state.error}</p>}
      <input type="hidden" name="taskId" value={taskId} />
      <p><label><input type="checkbox" name="confirmDelete" checked={sure} onChange={e => setSure(e.target.checked)} /> Yes, delete “{taskName}”</label></p>
      <button type="submit" className="button-secondary" disabled={!sure || pending}>{pending ? "Deleting…" : "Delete task"}</button>
    </form>
  </details>;
}
