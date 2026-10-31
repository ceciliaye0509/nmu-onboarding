"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type ProjectOptions = {
  sites: { id: string; name: string }[];
  templates: { id: string; name: string; stepCount: number }[];
};

type GenerationResult = {
  sessionId: string;
  sessionCreated: boolean;
  totalSteps: number;
  tasksCreated: number;
  tasksAlreadyPresent: number;
  unassignedTasks: { name: string; role: string }[];
};

export default function ProjectForm() {
  const [options, setOptions] = useState<ProjectOptions | null>(null);
  const [siteId, setSiteId] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<GenerationResult | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/projects", { cache: "no-store" })
      .then(async (response) => {
        const body = (await response.json()) as ProjectOptions | { error?: string };
        if (!response.ok) {
          throw new Error("error" in body ? body.error : "Could not load project options.");
        }
        if (!cancelled) {
          const data = body as ProjectOptions;
          setOptions(data);
          setSiteId(data.sites[0]?.id ?? "");
          setTemplateId(data.templates[0]?.id ?? "");
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : "Could not load project options.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    setError("");
    setResult(null);

    const site = options?.sites.find((option) => option.id === siteId);
    const template = options?.templates.find((option) => option.id === templateId);
    if (!site || !template || !startDate) {
      setError("Choose a site, a profile, and a Day 1 date.");
      return;
    }

    const confirmed = window.confirm(
      `Create a ${template.name} project for ${site.name} starting ${startDate}? This writes one Session and up to ${template.stepCount} Work tasks to the development Airtable base.`,
    );
    if (!confirmed) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, templateId, startDate }),
      });
      const body = (await response.json()) as GenerationResult | { error?: string };
      if (!response.ok) {
        throw new Error("error" in body ? body.error : "Project creation failed.");
      }
      setResult(body as GenerationResult);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Project creation failed.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <main>
      <p className="stage-link"><a href="/">← Back to Stage 1</a></p>
      <h2>Create a project</h2>
      <p className="muted">
        This form writes to the team’s development Airtable base. The profile’s
        steps create the project’s tasks; due dates come from the Airtable
        formula.
      </p>

      {loading ? <p>Loading sites and profiles…</p> : null}
      {!loading && options?.templates.length === 0 ? (
        <p className="error">No active profile with Steps is available.</p>
      ) : null}

      {!loading && options ? (
        <form className="project-form" onSubmit={handleSubmit}>
          <label>
            Site
            <select value={siteId} onChange={(event) => setSiteId(event.target.value)} required>
              {options.sites.map((site) => (
                <option key={site.id} value={site.id}>{site.name}</option>
              ))}
            </select>
          </label>
          <label>
            Site-type profile
            <select
              value={templateId}
              onChange={(event) => setTemplateId(event.target.value)}
              required
            >
              {options.templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name} ({template.stepCount} steps)
                </option>
              ))}
            </select>
          </label>
          <label>
            Program Day 1
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              required
            />
          </label>
          <button type="submit" disabled={submitting || !siteId || !templateId}>
            {submitting ? "Generating tasks…" : "Create project and tasks"}
          </button>
        </form>
      ) : null}

      {error ? <p className="error" role="alert">{error}</p> : null}

      {result ? (
        <section className="result" aria-live="polite">
          <h3>Project created</h3>
          <p>
            {result.sessionCreated ? "Created a new Session" : "Resumed the matching Session"};
            created {result.tasksCreated} of {result.totalSteps} tasks.
            {result.tasksAlreadyPresent > 0
              ? ` ${result.tasksAlreadyPresent} tasks were already present.`
              : ""}
          </p>
          {result.unassignedTasks.length > 0 ? (
            <>
              <p>
                {result.unassignedTasks.length} task(s) have no Active user for
                their first Role, so Owner was left blank:
              </p>
              <ul>
                {result.unassignedTasks.slice(0, 8).map((task, index) => (
                  <li key={`${task.name}-${index}`}>
                    {task.name} — {task.role}
                  </li>
                ))}
              </ul>
              {result.unassignedTasks.length > 8 ? <p>And more…</p> : null}
            </>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
