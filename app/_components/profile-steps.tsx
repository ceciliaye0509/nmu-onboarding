"use client";

import { useState } from "react";

type Step = { id: string; name: string; days: number | null; category: string };
type Template = { id: string; name: string; stepCount: number; steps: Step[] };

/**
 * Profile picker for Create project.
 * "No profile" makes an empty project. "Choose which steps to include" lets the
 * person untick steps they do not want. The server checks everything again.
 */
export default function ProfileSteps({ templates, defaultTemplateId }: { templates: Template[]; defaultTemplateId: string }) {
  const [templateId, setTemplateId] = useState(defaultTemplateId);
  const [custom, setCustom] = useState(false);
  const template = templates.find((t) => t.id === templateId);
  const [chosen, setChosen] = useState<Set<string>>(new Set(template?.steps.map((s) => s.id) ?? []));

  const changeTemplate = (id: string) => {
    setTemplateId(id);
    setChosen(new Set(templates.find((t) => t.id === id)?.steps.map((s) => s.id) ?? []));
  };
  const toggle = (id: string) =>
    setChosen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div>
      {/* Clearer wording (Nov 22, Cecilia Ye, NMU dry-run feedback: "Profile" was confusing). */}
      <p className="small muted" style={{ marginTop: 0 }}>Which list of tasks this site needs, for example YMCA or NonYMCA. <a href="/templates">See or edit the task templates</a></p>
      <select id="templateId" name="templateId" required value={templateId} onChange={(e) => changeTemplate(e.target.value)}>
        <option value="" disabled>Choose a task template…</option>
        <option value="none">No template (empty project, add tasks yourself)</option>
        {templates.map((t) => (
          <option key={t.id} value={t.id}>{t.name} ({t.stepCount} steps)</option>
        ))}
      </select>

      {templateId === "none" && <p className="muted small">The project is created with no tasks. Use “Add task” on the project page afterwards.</p>}

      {template && (
        <>
          <p>
            <label>
              <input type="checkbox" name="customSteps" checked={custom} onChange={(e) => setCustom(e.target.checked)} /> Choose which steps to include
            </label>
          </p>
          {custom && (
            <div>
              <p className="small">
                {chosen.size} of {template.steps.length} steps selected.{chosen.size === 0 ? " With none selected, the project is created with no tasks." : ""}{" "}
                <button type="button" className="button-secondary" onClick={() => setChosen(new Set(template.steps.map((s) => s.id)))}>Select all</button>{" "}
                <button type="button" className="button-secondary" onClick={() => setChosen(new Set())}>Select none</button>
              </p>
              <div style={{ maxHeight: "20rem", overflowY: "auto", border: "1px solid #ccc", borderRadius: 8, padding: "0.5rem 0.75rem" }}>
                {template.steps.map((s) => (
                  <label key={s.id} style={{ display: "block", padding: "0.15rem 0" }}>
                    <input type="checkbox" name="stepIds" value={s.id} checked={chosen.has(s.id)} onChange={() => toggle(s.id)} /> {s.name || "(no name)"}
                    <span className="muted small"> {s.days === null ? "no Days value" : s.days >= 0 ? `${s.days} days before Day 1` : `${-s.days} days after Day 1`}{s.category ? ` · ${s.category}` : ""}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
