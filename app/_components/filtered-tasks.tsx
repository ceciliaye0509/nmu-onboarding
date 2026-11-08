"use client";
import { useState } from "react";
import type { Task } from "@/lib/airtable/load-app-data";
import { EMPTY_TASK_FILTERS, filterTasks, taskFilterError, type TaskFilterValues } from "@/lib/task-filters";
import TaskTable from "./task-table";

export default function FilteredTasks({ tasks, today, showCompleted = false, showProject = true, scope = "your assigned tasks" }: { tasks: Task[]; today: string; showCompleted?: boolean; showProject?: boolean; scope?: string }) {
  const [filters, setFilters] = useState<TaskFilterValues>({ ...EMPTY_TASK_FILTERS });
  const [doneVisible, setDoneVisible] = useState(showCompleted);
  const filtered = filterTasks(tasks, filters);
  const error = taskFilterError(filters);
  const options = (key: "program" | "state" | "city" | "category") => [...new Set(tasks.map(t => t[key]).filter(Boolean))].sort();
  const selects = [{ key: "program", label: "Program" }, { key: "state", label: "State" }, { key: "city", label: "City" }, { key: "category", label: "Task type" }] as const;
  const sections: { title: string; status: Task["status"]; className?: string }[] = [
    { title: "Overdue", status: "overdue", className: "section-overdue" },
    { title: "Due in the next 7 days", status: "due-soon" },
    { title: "Later", status: "upcoming" },
    { title: "No due date", status: "no-date" },
  ];
  const completed = filtered.filter(t => t.status === "done").sort((a, b) => b.completedDate.localeCompare(a.completedDate));
  const visibleOpen = filtered.filter(t => t.status !== "done");
  return <>
    <form className="task-filters" onSubmit={event => event.preventDefault()}>
      <div className="task-filter-fields">
        {selects.map(({ key, label }) => <label key={key}>{label}<select value={filters[key]} onChange={event => setFilters(current => ({ ...current, [key]: event.target.value }))}>
          <option value="">All {key === "category" ? "task types" : key === "city" ? "cities" : `${label.toLowerCase()}s`}</option>
          {tasks.some(t => !t[key]) && <option value="__none__">{key === "category" ? "Uncategorized" : "Not set"}</option>}
          {options(key).map(value => <option key={value} value={value}>{value}</option>)}
        </select></label>)}
        <label>Due from<input type="text" inputMode="numeric" placeholder="MM/DD/YYYY" value={filters.from} onChange={event => setFilters(current => ({ ...current, from: event.target.value }))} /></label>
        <label>Due through<input type="text" inputMode="numeric" placeholder="MM/DD/YYYY" value={filters.through} onChange={event => setFilters(current => ({ ...current, through: event.target.value }))} /></label>
      </div>
      <div className="task-filter-footer"><span className="small muted">Filters update instantly. Date ranges include both dates.</span><button className="button-secondary" type="button" onClick={() => setFilters({ ...EMPTY_TASK_FILTERS })}>Clear filters</button></div>
    </form>
    {error && <p className="error" role="alert">{error}</p>}
    <p className="small muted" role="status">{filtered.length} of {tasks.length} {scope} match these filters ({visibleOpen.length} open, {completed.length} completed).</p>
    {!visibleOpen.length && !error && <p className="empty">No open tasks match these filters.</p>}
    {sections.map(section => {
      const items = filtered.filter(t => t.status === section.status);
      return items.length ? <section key={section.status} className={section.className}><h3>{section.title} ({items.length})</h3><div className="template-table-wrap"><TaskTable tasks={items} today={today} showProject={showProject} /></div></section> : null;
    })}
    <section><h3>Done ({completed.length}) <button type="button" className="button-secondary task-done-toggle" onClick={() => setDoneVisible(value => !value)} aria-expanded={doneVisible}>{doneVisible ? "Hide" : "Show"}</button></h3>
      {doneVisible && (completed.length ? <div className="template-table-wrap"><TaskTable tasks={completed} today={today} showProject={showProject} /></div> : <p className="muted">No completed tasks match these filters.</p>)}
    </section>
  </>;
}
