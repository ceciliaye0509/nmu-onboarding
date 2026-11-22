"use client";
import { useActionState, useState } from "react";
import { deleteTask } from "./actions";

// Admin only, at the bottom of the task page (Nov 22). "Delete task…" shows a
// tick box first, so a task is not deleted by one stray click.
export default function DeleteTaskForm({ taskId, taskName }: { taskId: string; taskName: string }) {
  const [state, action, pending] = useActionState(deleteTask, {});
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  return <section className="danger-zone">
    {!open && <button type="button" className="button-secondary" onClick={() => setOpen(true)}>Delete task…</button>}
    {open && <form action={action}>
      <p className="small muted">Removes this one task from the project, with its notes and files. The template and the other tasks stay. This cannot be undone.</p>
      {state.error && <p role="alert" className="error">{state.error}</p>}
      <input type="hidden" name="taskId" value={taskId} />
      <p><label><input type="checkbox" name="confirmDelete" checked={sure} onChange={e => setSure(e.target.checked)} /> Yes, delete “{taskName}”</label></p>
      <button type="submit" className="button-secondary" disabled={!sure || pending}>{pending ? "Deleting…" : "Delete task"}</button>{" "}
      <button type="button" className="button-secondary" onClick={() => { setOpen(false); setSure(false); }}>Cancel</button>
    </form>}
  </section>;
}
