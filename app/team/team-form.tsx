"use client";
import { useActionState, useState } from "react";
import { saveTeam } from "./actions";

type Member = { id: string; name: string; active: boolean; selected: boolean };

export default function TeamForm({ leaderId, revision, staff, blocked }: {
  leaderId: string; revision: string; staff: Member[]; blocked: boolean;
}) {
  const original = staff.filter(s => s.selected).map(s => s.id);
  const [selected, setSelected] = useState(original);
  const [toAdd, setToAdd] = useState("");
  const [state, action, pending] = useActionState(saveTeam, {});
  const byId = new Map(staff.map(s => [s.id, s]));
  const team = selected.map(id => byId.get(id)).filter((s): s is Member => Boolean(s));
  const others = staff.filter(s => !selected.includes(s.id));
  const removed = original.filter(id => !selected.includes(id)).map(id => byId.get(id)?.name || id);
  const added = selected.filter(id => !original.includes(id)).length;
  return <form action={action} className="template-editor">
    <h3>Staff managed by this leader</h3>
    <p className="muted">This leader can edit these staff members&apos; tasks (mark done or reopen, notes, links). Everyone can still see every task. Changes apply when you select Save team.</p>
    {state.error && <p className="error" role="alert">{state.error}</p>}
    <input type="hidden" name="leaderId" value={leaderId} />
    <input type="hidden" name="revision" value={revision} />
    {selected.map(id => <input key={id} type="hidden" name="staffId" value={id} />)}
    <fieldset className="template-controls" disabled={blocked || pending}>
      {team.length === 0 && <p className="empty">No staff on this team yet. Add someone below.</p>}
      <ul className="team-members" style={{ listStyle: "none", padding: 0 }}>
        {team.map(s => <li key={s.id} style={{ display: "flex", gap: "0.75rem", alignItems: "center", padding: "0.25rem 0" }}>
          <span>{s.name}{!s.active && " (Inactive)"}</span>
          <button type="button" className="button-secondary" onClick={() => setSelected(current => current.filter(id => id !== s.id))}>Remove from my team</button>
        </li>)}
      </ul>
      {others.length > 0 && <p>
        <label>Add staff <select value={toAdd} onChange={e => setToAdd(e.target.value)}>
          <option value="">Choose a person…</option>
          {others.map(s => <option key={s.id} value={s.id}>{s.name}{!s.active ? " (Inactive)" : ""}</option>)}
        </select></label>{" "}
        <button type="button" className="button-secondary" disabled={!toAdd} onClick={() => { setSelected(current => [...current, toAdd]); setToAdd(""); }}>Add to my team</button>{" "}
        <button type="button" className="button-secondary" onClick={() => setSelected(staff.map(s => s.id))}>Add all staff</button>
      </p>}
      {removed.length > 0 && <p className="notice" role="status">After you save, {removed.join(", ")} will no longer be on this team, so this leader <strong>will no longer be able to edit their tasks</strong>. Nothing is deleted, the tasks and their assignments stay as they are, and everyone can still see every task.</p>}
      {added > 0 && <p className="small muted">{added} person(s) will be added.</p>}
      <p className="small muted">One staff member can have several leaders. Other leaders&apos; lists are preserved.</p>
      <button type="submit" className="button-primary">{pending ? "Saving team…" : "Save team"}</button>
    </fieldset>
  </form>;
}
