"use client";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { EditableTemplate, TemplateRole } from "@/lib/templates/data";
import { DEFAULT_CATEGORIES, type TemplateStep } from "@/lib/templates/rules";
import { plural } from "@/lib/plural";
import { describeDayOffset } from "@/lib/day-offset";
import { saveTemplate } from "./actions";

// The Save template button sits in a bar that stays at the bottom of the screen, so a
// change to step 1 of 141 can be saved without scrolling to the end (Nov 30, Cecilia Ye).
function Controls({ blocked, dirty, children }: { blocked: boolean; dirty: boolean; children: ReactNode }) {
  const { pending } = useFormStatus();
  return <fieldset disabled={blocked || pending} className="template-controls">
    {children}
    <div className="template-save-bar">
      <span className="small">{pending ? "Saving…" : dirty ? <strong className="unsaved">Unsaved changes</strong> : <span className="muted">No unsaved changes</span>}</span>
      <button className="button-primary" type="submit" disabled={pending || !dirty}>{pending ? "Saving template…" : "Save template"}</button>
    </div>
  </fieldset>;
}
export default function TemplateEditor({ template, initial, roles, categories, blocked }: { template?: EditableTemplate; initial?: { name: string; steps: TemplateStep[] }; roles: TemplateRole[]; categories: string[]; blocked: boolean }) {
  const [name, setName] = useState(template?.name || initial?.name || "");
  const [status, setStatus] = useState(template?.status || "Active");
  const [steps, setSteps] = useState<TemplateStep[]>(template?.steps || initial?.steps || []);
  const [expanded, setExpanded] = useState<string | null>((template?.steps || initial?.steps)?.[0]?.key || null);
  // A copy or a blank template counts as unsaved from the start; an existing one once it differs.
  const [saved] = useState(() => template ? JSON.stringify({ name: template.name, status: template.status, steps: template.steps }) : "");
  const dirty = JSON.stringify({ name, status, steps }) !== saved;
  useEffect(() => {
    if (!dirty || blocked) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, blocked]);
  // Small animations (Nov 30, Cecilia Ye): a step opened by a click slides open, and a
  // moved step flashes light blue once. Nothing moves when the page first loads.
  const [openedByClick, setOpenedByClick] = useState(false);
  const [movedKey, setMovedKey] = useState<string | null>(null);
  const [state, action] = useActionState(saveTemplate, {});
  // Drag a step by its handle (shown on hover), or long-press its title (about 0.4 s),
  // then drop it: a line shows where it will land (Nov 29, Carmen).
  const [armed, setArmed] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragKey = useRef<string | null>(null);
  function startHold(key: string) { cancelHold(); holdTimer.current = setTimeout(() => setArmed(key), 400); }
  function cancelHold() { if (holdTimer.current) clearTimeout(holdTimer.current); holdTimer.current = null; }
  function endDrag() { cancelHold(); dragKey.current = null; setArmed(null); setOverKey(null); }
  // Where the dragged step will land: after the target when moving down, before it when moving up (same as moveTo).
  const dragFrom = dragKey.current ? steps.findIndex(s => s.key === dragKey.current) : -1;
  function moveTo(fromKey: string, toKey: string) {
    if (fromKey === toKey) return;
    setMovedKey(fromKey);
    setSteps(items => {
      const from = items.findIndex(s => s.key === fromKey), to = items.findIndex(s => s.key === toKey);
      if (from < 0 || to < 0) return items;
      const result = [...items];
      const [moved] = result.splice(from, 1);
      result.splice(to, 0, moved);
      return result;
    });
  }
  function update(key: string, patch: Partial<TemplateStep>) {
    setSteps(items => items.map(s => s.key === key ? { ...s, ...patch } : s));
  }
  function move(index: number, delta: number) {
    setMovedKey(steps[index]?.key || null);
    setSteps(items => {
      const result = [...items];
      [result[index], result[index + delta]] = [result[index + delta], result[index]];
      return result;
    });
  }
  function addStep() {
    const key = `new-${crypto.randomUUID()}`;
    setSteps(items => [...items, { key, name: "", description: "", days: 0, roleIds: [], category: "", dependencyKeys: [] }]);
    setExpanded(key);
    setOpenedByClick(true);
  }
  return <form action={action} className="template-editor">
    <h3>{template ? "Edit template" : initial ? "Create template (copy)" : "Create template"}</h3>
    <p className="muted">Changes are saved only when you select Save template. Existing projects keep their tasks.</p>
    {initial && <p className="small muted">This is a copy. Nothing is saved until you select Save template. Change the name, edit or remove steps, then save.</p>}
    {template && <p className="small muted">Renaming this template updates its displayed name on existing projects. Their project names, tasks, dates and assignments stay the same.</p>}
    {state.error && <p className="error" role="alert">{state.error}</p>}
    <input name="id" type="hidden" value={template?.id || ""} />
    <input name="revision" type="hidden" value={template?.revision || ""} />
    <input name="draft" type="hidden" value={JSON.stringify({ name, status, steps })} />
    <Controls blocked={blocked} dirty={dirty}>
      <div className="template-fields">
        <label>Template name<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Status<select value={status} onChange={e => setStatus(e.target.value as "Active" | "Inactive")}><option>Active</option><option>Inactive</option></select></label>
      </div>
      <p className="small muted">Inactive templates are kept for reference and cannot be used for new projects.</p>
      <datalist id="template-categories">{[...new Set([...DEFAULT_CATEGORIES, ...categories, ...steps.map(s => s.category)])].filter(Boolean).map(c => <option key={c} value={c} />)}</datalist>
      <h3>Steps ({steps.length})</h3>
      {!steps.length && <p className="empty">No steps yet. Add your first step below.</p>}
      <p className="small muted">Each step&apos;s due date is worked out from the project&apos;s Day 1: enter how many days before Day 1 it is due (0 for Day 1 itself, a negative number for after Day 1).</p>
      <p className="small muted">To reorder, drag a step by its ⠿ handle, or use Up and Down.</p>
      <ol className="template-step-list">
        {steps.map((step, index) => <li key={step.key}
          draggable={armed === step.key}
          onDragStart={e => { dragKey.current = step.key; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", step.key); }}
          onDragOver={e => { if (dragKey.current) { e.preventDefault(); setOverKey(step.key); } }}
          onDrop={e => { e.preventDefault(); if (dragKey.current) moveTo(dragKey.current, step.key); endDrag(); }}
          onDragEnd={endDrag}
          onAnimationEnd={e => { if (e.target === e.currentTarget) setMovedKey(null); }}
          className={[armed === step.key && "dragging", movedKey === step.key && "just-moved", overKey === step.key && dragFrom >= 0 && dragFrom !== index && (index > dragFrom ? "drop-after" : "drop-before")].filter(Boolean).join(" ") || undefined}>
          <div className="template-step-heading" onPointerDown={() => startHold(step.key)} onPointerUp={cancelHold} onPointerLeave={() => { if (!dragKey.current) cancelHold(); }}>
            <span className="drag-handle" aria-hidden="true" title="Drag to reorder" onPointerDown={e => { e.stopPropagation(); cancelHold(); setArmed(step.key); }} onPointerUp={() => { if (!dragKey.current) setArmed(null); }}>⠿</span>
            <button className="button-secondary step-title" type="button" aria-expanded={expanded === step.key} onClick={() => { setOpenedByClick(true); setExpanded(expanded === step.key ? null : step.key); }}>{index + 1}. {step.name || "New step"}</button>
            <div className="template-step-tools">
              <button className="button-secondary" type="button" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}>Up</button>
              <button className="button-secondary" type="button" aria-label={`Move step ${index + 1} down`} disabled={index === steps.length - 1} onClick={() => move(index, 1)}>Down</button>
              <button className="button-secondary" type="button" aria-label={`Remove step ${index + 1}`} onClick={() => setSteps(items => items.filter(s => s.key !== step.key).map(s => ({ ...s, dependencyKeys: s.dependencyKeys.filter(key => key !== step.key) })))}>Remove</button>
            </div>
          </div>
          {expanded === step.key && <div className={openedByClick ? "template-step-body reveal" : "template-step-body"}>
            <div className="template-fields">
              <label>Task name<input required maxLength={300} value={step.name} onChange={e => update(step.key, { name: e.target.value })} /></label>
              <label>Days before Day 1<input type="number" step={1} min={-36500} max={36500} required value={step.days ?? ""} onChange={e => update(step.key, { days: e.target.value === "" ? null : Number(e.target.value) })} /><span className="field-hint" aria-live="polite">{describeDayOffset(step.days)}</span></label>
              <label>Task type<input list="template-categories" maxLength={80} placeholder="Select or type a new type" value={step.category} onChange={e => update(step.key, { category: e.target.value })} /></label>
            </div>
            <label>Description<textarea rows={3} maxLength={10000} value={step.description} onChange={e => update(step.key, { description: e.target.value })} /></label>
            <fieldset className="template-roles"><legend>Job titles (who does this step)</legend>{roles.map(role => <label key={role.id}><input type="checkbox" checked={step.roleIds.includes(role.id)} onChange={e => update(step.key, { roleIds: e.target.checked ? [...step.roleIds, role.id] : step.roleIds.filter(id => id !== role.id) })} />{role.name}</label>)}</fieldset>
            {step.dependencyKeys.length > 0 && <p className="small muted">{plural(step.dependencyKeys.length, "existing dependency link")} will be preserved.</p>}
          </div>}
        </li>)}
      </ol>
      <p><button className="button-secondary" type="button" disabled={steps.length >= 300} onClick={addStep}>Add step</button></p>
    </Controls>
  </form>;
}
