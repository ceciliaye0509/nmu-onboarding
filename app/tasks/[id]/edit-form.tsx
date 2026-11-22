"use client";
import { useActionState, useState } from "react";
import { DEFAULT_CATEGORIES } from "@/lib/templates/rules";
import { saveTaskDetails } from "./actions";

export default function TaskEditForm({ task, users, categories }: {
  task: { id: string; name: string; dueDate: string; category: string }; users: { id: string; name: string }[]; categories: string[];
}) {
  const [state, action, pending] = useActionState(saveTaskDetails, {});
  const [replace, setReplace] = useState(false);
  const date = task.dueDate ? `${task.dueDate.slice(5, 7)}/${task.dueDate.slice(8, 10)}/${task.dueDate.slice(0, 4)}` : "";
  return <details className="overdue-details"><summary>Edit task details</summary>
    <form action={action} className="template-editor">
      <p className="muted">Changes apply to this task only. The reusable template stays unchanged. Blank date or task type fields keep their current values.</p>
      {state.error && <p role="alert" className="error">{state.error}</p>}
      <input type="hidden" name="taskId" value={task.id} />
      <fieldset disabled={pending} className="template-controls">
        <div className="template-fields">
          <label>Task name<input name="name" required maxLength={300} defaultValue={task.name} /></label>
          <label>Due date<input name="dueDate" type="text" inputMode="numeric" placeholder="MM/DD/YYYY" defaultValue={date} /></label>
          <label>Task type<input name="category" list="edit-task-types" maxLength={80} defaultValue={task.category} /></label>
        </div>
        <datalist id="edit-task-types">{[...new Set([...DEFAULT_CATEGORIES, ...categories])].filter(Boolean).map(value => <option key={value} value={value} />)}</datalist>
        <p className="team-members"><label><input type="checkbox" name="replaceAssignments" checked={replace} onChange={e => setReplace(e.target.checked)} />Replace current assignments</label></p>
        {replace && <fieldset className="template-roles"><legend>New task owners</legend>
          <p className="small muted">This replaces the current people, job titles and access groups with the selected owners.</p>
          {users.map(u => <label key={u.id}><input type="checkbox" name="ownerIds" value={u.id} />{u.name}</label>)}
        </fieldset>}
        <button type="submit" className="button-primary">{pending ? "Saving task…" : "Save task details"}</button>
      </fieldset>
    </form>
  </details>;
}
