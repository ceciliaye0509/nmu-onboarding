"use client";

import { useActionState, useState } from "react";
import { DEFAULT_CATEGORIES } from "@/lib/templates/rules";
import { addProjectTask, addProjectTasks } from "./actions";

export type TaskPreset = { id: string; label: string; name: string; dueDate: string; category: string; note: string };
type AddTaskProps = {
  projectId: string; defaultOwnerId: string; users: { id: string; name: string }[]; categories: string[]; presets: TaskPreset[]; ownTasksOnly: boolean;
};

/** One extra task for this project. Its template stays unchanged. */
export function SingleTaskForm({ projectId, defaultOwnerId, users, categories, presets, ownTasksOnly }: AddTaskProps) {
  const [state, action, pending] = useActionState(addProjectTask, {});
  const [draft, setDraft] = useState({ name: "", dueDate: "", category: "", note: "" });
  return <>
    <form action={action} className="template-editor">
      <p className="muted">This task belongs only to this project. Its template stays unchanged.</p>
      {ownTasksOnly && <p className="small muted">You can add tasks only for yourself, in projects you work on.</p>}
      {state.error && <p role="alert" className="error">{state.error}</p>}
      <input type="hidden" name="projectId" value={projectId} />
      <fieldset className="template-controls" disabled={pending}>
        {presets.length > 0 && <p><label>Start from a template step (optional)<select defaultValue="" onChange={event => {
          const preset = presets.find(p => p.id === event.target.value);
          if (preset) setDraft({ name: preset.name, dueDate: preset.dueDate, category: preset.category, note: preset.note });
        }}><option value="">Enter a task manually</option>{presets.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label></p>}
        <div className="template-fields">
          <label>Task name<input name="name" maxLength={300} required value={draft.name} onChange={e => setDraft(current => ({ ...current, name: e.target.value }))} /></label>
          <label>Due date (optional)<input name="dueDate" type="text" inputMode="numeric" placeholder="MM/DD/YYYY" value={draft.dueDate} onChange={e => setDraft(current => ({ ...current, dueDate: e.target.value }))} /></label>
          <label>Owner<select name="ownerId" defaultValue={defaultOwnerId} required>{users.map(u => <option value={u.id} key={u.id}>{u.name}</option>)}</select></label>
          <label>Task type<input name="category" maxLength={80} list="extra-task-types" placeholder="Select or type a new type" value={draft.category} onChange={e => setDraft(current => ({ ...current, category: e.target.value }))} /></label>
        </div>
        <datalist id="extra-task-types">{[...new Set([...DEFAULT_CATEGORIES, ...categories])].filter(Boolean).map(value => <option key={value} value={value} />)}</datalist>
        <p><label>Initial note (optional)<textarea name="note" rows={3} maxLength={10000} value={draft.note} onChange={e => setDraft(current => ({ ...current, note: e.target.value }))} /></label></p>
        <button type="submit" className="button-primary">{pending ? "Adding task…" : "Add task"}</button>
      </fieldset>
    </form>
  </>;
}

/** Several template steps at once, each a task with its due date from Day 1. */
export function BulkStepsForm({ projectId, defaultOwnerId, users, presets }: AddTaskProps) {
  const [bulkState, bulkAction, bulkPending] = useActionState(addProjectTasks, {});
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const shown = presets.filter(p => p.label.toLowerCase().includes(search.trim().toLowerCase()));
  const toggle = (id: string) => setPicked(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const tasksJson = JSON.stringify(presets.filter(p => picked.has(p.id)).map(p => ({ name: p.name, dueDate: p.dueDate, category: p.category })));
  return <>
      <form action={bulkAction} className="template-editor">
        <p className="muted">Tick the steps you want. Each becomes a task in this project with its due date from Day 1. Steps already in this project are skipped.</p>
        {bulkState.error && <p role="alert" className="error">{bulkState.error}</p>}
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="tasks" value={tasksJson} />
        <fieldset className="template-controls" disabled={bulkPending}>
          <label>Search steps<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Type to filter the list" /></label>
          <p className="small">{picked.size} selected.{" "}
            <button type="button" className="button-secondary" onClick={() => setPicked(current => new Set([...current, ...shown.map(p => p.id)]))}>Select all shown</button>{" "}
            <button type="button" className="button-secondary" onClick={() => setPicked(new Set())}>Clear</button></p>
          <div style={{ maxHeight: "20rem", overflowY: "auto", border: "1px solid #ccc", borderRadius: 8, padding: "0.5rem 0.75rem" }}>
            {shown.map(p => <label key={p.id} style={{ display: "block", padding: "0.15rem 0" }}><input type="checkbox" checked={picked.has(p.id)} onChange={() => toggle(p.id)} /> {p.label}{p.dueDate ? <span className="muted small"> · due {p.dueDate}</span> : null}</label>)}
          </div>
          <label>Owner for all of them<select name="ownerId" defaultValue={defaultOwnerId} required>{users.map(u => <option value={u.id} key={u.id}>{u.name}</option>)}</select></label>
          <button type="submit" className="button-primary" disabled={picked.size === 0}>{bulkPending ? "Adding tasks…" : `Add ${picked.size} task(s)`}</button>
        </fieldset>
      </form>
  </>;
}
