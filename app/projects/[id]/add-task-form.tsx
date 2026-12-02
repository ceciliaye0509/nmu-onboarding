"use client";

import { useActionState, useState } from "react";
import { DEFAULT_CATEGORIES } from "@/lib/templates/rules";
import { plural } from "@/lib/plural";
import { formatDate } from "@/lib/dates";
import { addProjectTask, addProjectTasks } from "./actions";
import AssignOptions, { type PickerRole, type PickerUser } from "@/app/_components/assign-options";

export type TaskPreset = { id: string; label: string; name: string; dueDate: string; category: string; note: string; roleIds: string[] };
type AddTaskProps = {
  projectId: string; viewerId: string; users: PickerUser[]; roles: PickerRole[]; categories: string[]; presets: TaskPreset[]; ownTasksOnly: boolean;
};

// Who the new task is for (Dec 1, Cecilia Ye): Admins pick job titles and/or people with the
// same picker as the task page; Staff can add tasks only for themselves, so there is no choice.
function AssignTo({ ownTasksOnly, viewerId, users, roles, roleIds = [] }: Pick<AddTaskProps, "ownTasksOnly" | "viewerId" | "users" | "roles"> & { roleIds?: string[] }) {
  if (ownTasksOnly) return <p className="small">Assigned to you.<input type="hidden" name="ownerIds" value={viewerId} /></p>;
  return <div className="assign-picker"><AssignOptions users={users} roles={roles} roleIds={roleIds} /></div>;
}

/** One extra task for this project. Its template stays unchanged. */
export function SingleTaskForm({ projectId, viewerId, users, roles, categories, presets, ownTasksOnly }: AddTaskProps) {
  const [state, action, pending] = useActionState(addProjectTask, {});
  const [draft, setDraft] = useState({ name: "", dueDate: "", category: "", note: "", roleIds: [] as string[] });
  return <>
    <form action={action} className="template-editor">
      <p className="muted">This task belongs only to this project. Its template stays unchanged.</p>
      {ownTasksOnly && <p className="small muted">You can add tasks only for yourself, in projects you work on.</p>}
      {state.error && <p role="alert" className="error">{state.error}</p>}
      <input type="hidden" name="projectId" value={projectId} />
      <fieldset className="template-controls" disabled={pending}>
        {presets.length > 0 && <p><label>Start from a template step (optional)<select defaultValue="" onChange={event => {
          const preset = presets.find(p => p.id === event.target.value);
          if (preset) setDraft({ name: preset.name, dueDate: preset.dueDate, category: preset.category, note: preset.note, roleIds: preset.roleIds });
        }}><option value="">Enter a task manually</option>{presets.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label></p>}
        <div className="template-fields">
          <label>Task name<input name="name" maxLength={300} required value={draft.name} onChange={e => setDraft(current => ({ ...current, name: e.target.value }))} /></label>
          <label>Due date (optional)<input name="dueDate" type="date" value={draft.dueDate} onChange={e => setDraft(current => ({ ...current, dueDate: e.target.value }))} /></label>
          <label>Task type<input name="category" maxLength={80} list="extra-task-types" placeholder="Select or type a new type" value={draft.category} onChange={e => setDraft(current => ({ ...current, category: e.target.value }))} /></label>
        </div>
        <datalist id="extra-task-types">{[...new Set([...DEFAULT_CATEGORIES, ...categories])].filter(Boolean).map(value => <option key={value} value={value} />)}</datalist>
        <h4 className="form-subhead">Assigned to</h4>
        {/* key: picking a template step ticks that step's job titles */}
        <AssignTo key={draft.roleIds.join()} ownTasksOnly={ownTasksOnly} viewerId={viewerId} users={users} roles={roles} roleIds={draft.roleIds} />
        <p><label>Initial note (optional)<textarea name="note" rows={3} maxLength={10000} value={draft.note} onChange={e => setDraft(current => ({ ...current, note: e.target.value }))} /></label></p>
        <button type="submit" className="button-primary" disabled={pending}>{pending ? "Adding task…" : "Add task"}</button>
      </fieldset>
    </form>
  </>;
}

/** Several template steps at once, each a task with its due date from Day 1. */
export function BulkStepsForm({ projectId, viewerId, users, roles, presets, ownTasksOnly }: AddTaskProps) {
  const [bulkState, bulkAction, bulkPending] = useActionState(addProjectTasks, {});
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"step" | "pick">(ownTasksOnly ? "pick" : "step");
  const withoutTitles = presets.filter(p => picked.has(p.id) && p.roleIds.length === 0).length;
  const shown = presets.filter(p => p.label.toLowerCase().includes(search.trim().toLowerCase()));
  const toggle = (id: string) => setPicked(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const tasksJson = JSON.stringify(presets.filter(p => picked.has(p.id)).map(p => ({ name: p.name, dueDate: p.dueDate, category: p.category, roleIds: p.roleIds })));
  return <>
      <form action={bulkAction} className="template-editor">
        <p className="muted">Tick the steps you want. Each becomes a task in this project with its due date from Day 1. Steps already in this project are skipped.</p>
        {bulkState.error && <p role="alert" className="error">{bulkState.error}</p>}
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="tasks" value={tasksJson} />
        <fieldset className="template-controls" disabled={bulkPending}>
          <label>Search steps<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Type to filter the list" /></label>
          <p className="small">{picked.size} selected.{" "}
            <button type="button" className="button-secondary button-small" onClick={() => setPicked(current => new Set([...current, ...shown.map(p => p.id)]))}>Select all shown</button>{" "}
            <button type="button" className="button-secondary button-small" onClick={() => setPicked(new Set())}>Clear</button></p>
          <div className="check-list">
            {shown.map(p => <label key={p.id}><input type="checkbox" checked={picked.has(p.id)} onChange={() => toggle(p.id)} /> {p.label}{p.dueDate ? <span className="muted small"> · due {formatDate(p.dueDate)}</span> : null}</label>)}
          </div>
          <h4 className="form-subhead">Assigned to</h4>
          {ownTasksOnly ? <AssignTo ownTasksOnly viewerId={viewerId} users={users} roles={roles} /> : <>
            <input type="hidden" name="assignMode" value={mode} />
            <p className="assign-mode">
              <label><input type="radio" checked={mode === "step"} onChange={() => setMode("step")} /> Each step&apos;s own job titles, as when a project is created</label>
              <label><input type="radio" checked={mode === "pick"} onChange={() => setMode("pick")} /> The same job titles or people for all of them</label>
            </p>
            {mode === "step" && withoutTitles > 0 && <p className="small notice">{plural(withoutTitles, "chosen step")} {withoutTitles === 1 ? "has" : "have"} no job title and will be added with no one assigned. Assign {withoutTitles === 1 ? "it" : "them"} on the task page afterwards.</p>}
            {mode === "pick" && <AssignTo ownTasksOnly={false} viewerId={viewerId} users={users} roles={roles} />}
          </>}
          <button type="submit" className="button-primary" disabled={picked.size === 0 || bulkPending}>{bulkPending ? "Adding tasks…" : `Add ${plural(picked.size, "task")}`}</button>
        </fieldset>
      </form>
  </>;
}
