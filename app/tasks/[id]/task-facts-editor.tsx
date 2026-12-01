"use client";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_CATEGORIES } from "@/lib/templates/rules";
import { saveTaskDetails } from "./actions";
import AssignOptions from "@/app/_components/assign-options";

// Admin view of the task facts (Nov 22, Cecilia Ye, PM feedback): the name, due
// date and task type are edited right in the table, and "Change…" opens the
// people picker, instead of a folded "Edit task details" box further down.
// Saving uses the same server action and checks as before.
// Nov 30 (Cecilia Ye): the picker lists job titles and, under each job title, the people
// who hold it, with the current assignment already ticked. Save changes stays grey until
// something changes, and leaving the page with unsaved changes asks first.
export default function TaskFactsEditor({ task, users, roles, categories, status, dayOne, assignedLabel }: {
  task: { id: string; name: string; dueDate: string; category: string; ownerIds: string[]; assignedRoleIds: string[]; assignedUserTypes: string[] };
  users: { id: string; name: string; roleIds: string[] }[];
  roles: { id: string; name: string }[];
  categories: string[];
  status: ReactNode;
  dayOne: ReactNode;
  assignedLabel: string;
}) {
  const [state, action, pending] = useActionState(saveTaskDetails, {});
  const [changing, setChanging] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return <form action={action} onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
    {state.error && <p role="alert" className="error">{state.error}</p>}
    <input type="hidden" name="taskId" value={task.id} />
    <table className="facts facts-edit">
      <tbody>
        <tr><th>Status</th><td>{status}</td></tr>
        <tr><th><label htmlFor="task-name">Task name</label></th><td><input id="task-name" name="name" required maxLength={300} defaultValue={task.name} /></td></tr>
        <tr><th><label htmlFor="task-due">Due date</label></th><td><input id="task-due" name="dueDate" type="date" defaultValue={task.dueDate} /></td></tr>
        <tr>
          <th>Assigned to</th>
          <td>
            {assignedLabel || "—"}{" "}
            {!changing && <button type="button" className="button-secondary button-small" onClick={() => { setChanging(true); setDirty(true); }}>Change…</button>}
            {changing && <div className="assign-picker reveal">
              <input type="hidden" name="replaceAssignments" value="on" />
              <AssignOptions users={users} roles={roles} ownerIds={task.ownerIds} roleIds={task.assignedRoleIds} />
              {task.assignedUserTypes.length > 0 && <p className="muted small">This task is also assigned to {task.assignedUserTypes.map(t => `all ${t}`).join(", ")}; saving keeps only what is ticked here.</p>}
              <p><button type="button" className="button-secondary button-small" onClick={() => setChanging(false)}>Keep current assignment</button></p>
            </div>}
          </td>
        </tr>
        <tr>
          <th><label htmlFor="task-type">Task type</label></th>
          <td>
            <input id="task-type" name="category" list="edit-task-types" maxLength={80} defaultValue={task.category} />
            <datalist id="edit-task-types">{[...new Set([...DEFAULT_CATEGORIES, ...categories])].filter(Boolean).map(value => <option key={value} value={value} />)}</datalist>
          </td>
        </tr>
        <tr><th>Project Day 1</th><td>{dayOne}</td></tr>
      </tbody>
    </table>
    <p className="form-actions"><button type="submit" className="button-primary" disabled={pending || !dirty}>{pending ? "Saving…" : "Save changes"}</button>
      <span className="small muted">{dirty ? <strong className="unsaved">Unsaved changes</strong> : null}{dirty ? " · " : ""}Changes apply to this task only; the template stays the same.</span></p>
  </form>;
}
