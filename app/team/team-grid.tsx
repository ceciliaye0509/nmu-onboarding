"use client";
import { useActionState, useState } from "react";
import { saveTeamGrid } from "./actions";

type Person = { id: string; name: string; active: boolean };

/** Admin view: every Staff member (rows) against every Leader (columns) on one screen. */
export default function TeamGrid({ staff, leaders, initial, revision, blocked }: {
  staff: Person[]; leaders: Person[]; initial: string[]; revision: string; blocked: boolean;
}) {
  const [ticked, setTicked] = useState(new Set(initial));
  const [state, action, pending] = useActionState(saveTeamGrid, {});
  const original = new Set(initial);
  const added = [...ticked].filter(k => !original.has(k)).length;
  const removed = [...original].filter(k => !ticked.has(k)).length;
  const toggle = (key: string) => setTicked(c => { const n = new Set(c); if (n.has(key)) n.delete(key); else n.add(key); return n; });
  const leaderCount = (id: string) => staff.filter(s => ticked.has(`${s.id}|${id}`)).length;
  return <form action={action} className="template-editor">
    <h3>Who manages whom</h3>
    <p className="muted">Each row is a Staff member, each column a Leader. Tick a box so that leader can edit that person&apos;s tasks (mark done or reopen, notes, links). One person can have several leaders. Changes apply when you select Save.</p>
    {state.error && <p className="error" role="alert">{state.error}</p>}
    <input type="hidden" name="revision" value={revision} />
    {[...ticked].map(k => <input key={k} type="hidden" name="cell" value={k} />)}
    <fieldset className="template-controls" disabled={blocked || pending}>
      <div style={{ overflow: "auto", maxHeight: "28rem", border: "1px solid #ccd", borderRadius: 8 }}>
        <table>
          <thead><tr><th style={{ position: "sticky", top: 0, left: 0, zIndex: 3 }}>Staff</th>{leaders.map(l => <th key={l.id} style={{ textAlign: "center", position: "sticky", top: 0, zIndex: 2, whiteSpace: "nowrap" }}>{l.name}<br /><span className="small" style={{ opacity: 0.85 }}>{leaderCount(l.id)} staff</span></th>)}</tr></thead>
          <tbody>{staff.map(s => <tr key={s.id}>
            <td style={{ position: "sticky", left: 0, background: "white", zIndex: 1, whiteSpace: "nowrap" }}>{s.name}{!s.active && " (Inactive)"}</td>
            {leaders.map(l => <td key={l.id} style={{ textAlign: "center" }}><input type="checkbox" aria-label={`${l.name} manages ${s.name}`} checked={ticked.has(`${s.id}|${l.id}`)} onChange={() => toggle(`${s.id}|${l.id}`)} /></td>)}
          </tr>)}</tbody>
        </table>
      </div>
      {removed > 0 && <p className="notice" role="status">{removed} link(s) will be removed. After saving, those leaders can no longer edit that staff member&apos;s tasks. Nothing is deleted, and everyone can still see every task.</p>}
      {added > 0 && <p className="small muted">{added} link(s) will be added.</p>}
      <button type="submit" className="button-primary" disabled={added + removed === 0}>{pending ? "Saving…" : "Save teams"}</button>
    </fieldset>
  </form>;
}
