"use client";
import { useActionState, useState, type ReactNode } from "react";
import { DEFAULT_CATEGORIES } from "@/lib/templates/rules";
import { saveTaskDetails } from "./actions";

// Admin view of the task facts (Nov 22, Cecilia Ye, PM feedback): the name, due
// date and task type are edited right in the table, and "Change…" opens the
// people picker, instead of a folded "Edit task details" box further down.
// Saving uses the same server action and checks as before.
export default function TaskFactsEditor({ task, users, categories, status, dayOne, assignedLabel }: {
  task: { id: string; name: string; dueDate: string; category: string };
  users: { id: string; name: string }[];
  categories: string[];
  status: ReactNode;
  dayOne: ReactNode;
  assignedLabel: string;
}) {
  const [state, action, pending] = useActionState(saveTaskDetails, {});
  const [changing, setChanging] = useState(false);
  const date = task.dueDate ? `${task.dueDate.slice(5, 7)}/${task.dueDate.slice(8, 10)}/${task.dueDate.slice(0, 4)}` : "";
  return <form action={action}>
    {state.error && <p role="alert" className="error">{state.error}</p>}
    <input type="hidden" name="taskId" value={task.id} />
    <table className="facts facts-edit">
      <tbody>
        <tr><th>Status</th><td>{status}</td></tr>
        <tr><th><label htmlFor="task-name">Task name</label></th><td><input id="task-name" name="name" required maxLength={300} defaultValue={task.name} /></td></tr>
        <tr><th><label htmlFor="task-due">Due date</label></th><td><input id="task-due" name="dueDate" type="text" inputMode="numeric" placeholder="MM/DD/YYYY" defaultValue={date} /></td></tr>
        <tr>
          <th>Assigned to</th>
          <td>
            {assignedLabel || "—"}{" "}
            {!changing && <button type="button" className="button-secondary button-small" onClick={() => setChanging(true)}>Change…</button>}
            {changing && <fieldset className="template-roles">
              <legend>Assign to these people instead</legend>
              <input type="hidden" name="replaceAssignments" value="on" />
              {users.map(u => <label key={u.id}><input type="checkbox" name="ownerIds" value={u.id} />{u.name}</label>)}
              <p><button type="button" className="button-secondary button-small" onClick={() => setChanging(false)}>Keep current assignment</button></p>
            </fieldset>}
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
    <p className="form-actions"><button type="submit" className="button-primary" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
      <span className="small muted">Changes apply to this task only; the template stays the same.</span></p>
  </form>;
}
