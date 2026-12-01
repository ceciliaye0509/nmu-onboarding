"use client";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_CATEGORIES } from "@/lib/templates/rules";
import { saveTaskDetails } from "./actions";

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
  // Job titles someone active holds, plus any the task is already assigned to.
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
  const shownRoles = roles.filter(r => task.assignedRoleIds.includes(r.id) || users.some(u => u.roleIds.includes(r.id))).sort(byName);
  const peopleIn = (roleId: string) => users.filter(u => u.roleIds.includes(roleId)).sort(byName);
  const noTitle = users.filter(u => !u.roleIds.some(id => shownRoles.some(r => r.id === id))).sort(byName);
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
              <fieldset>
                <legend>Job titles <span className="muted small">(everyone with the job title)</span></legend>
                <div className="assign-options">
                  {shownRoles.map(r => <label key={r.id}><input type="checkbox" name="roleIds" value={r.id} defaultChecked={task.assignedRoleIds.includes(r.id)} />{r.name} <span className="muted small">· {peopleIn(r.id).length === 1 ? "1 person" : `${peopleIn(r.id).length} people`}</span></label>)}
                </div>
              </fieldset>
              <fieldset>
                <legend>People <span className="muted small">(only these people)</span></legend>
                {[...shownRoles.map(r => ({ title: r.name, people: peopleIn(r.id) })), { title: "No job title", people: noTitle }].filter(g => g.people.length).map(g => <div key={g.title} className="assign-group">
                  <span className="assign-group-title">{g.title}</span>
                  <div className="assign-options">
                    {g.people.map(u => <label key={`${g.title}:${u.id}`}><input type="checkbox" name="ownerIds" value={u.id} defaultChecked={task.ownerIds.includes(u.id)} />{u.name}</label>)}
                  </div>
                </div>)}
              </fieldset>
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
