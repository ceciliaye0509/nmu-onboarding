"use client";
import { useState } from "react";
import type { Task } from "@/lib/airtable/load-app-data";
import { formatDate } from "@/lib/dates";
import { EMPTY_TASK_FILTERS, filterTasks, presetRange, taskFilterError, type DatePreset, type TaskFilterValues } from "@/lib/task-filters";
import TaskTable from "./task-table";

// startWithOverdue: opened from an "N overdue" link, so start on the Overdue filter.
// openGroup: opened from a number on My work (Nov 30, Yurun), so start with that group open:
// "overdue", "due-soon", "done", or "open" for every group of open tasks.
export type OpenGroup = "overdue" | "due-soon" | "open" | "done";
export default function FilteredTasks({ tasks, today, showCompleted = false, showProject = true, scope = "your assigned tasks", startWithOverdue = false, openGroup }: { tasks: Task[]; today: string; showCompleted?: boolean; showProject?: boolean; scope?: string; startWithOverdue?: boolean; openGroup?: OpenGroup }) {
  const [filters, setFilters] = useState<TaskFilterValues>({ ...EMPTY_TASK_FILTERS, ...(startWithOverdue ? { dates: "overdue" as DatePreset } : {}) });
  const [doneVisible, setDoneVisible] = useState(showCompleted || openGroup === "done");
  // Collapsible groups (Nov 17, Cecilia Ye): by default only Due in the next
  // 7 days is open. Overdue shows its count and opens with Show (Nov 19,
  // Cecilia Ye, tester feedback: the overdue list filled the page on every
  // visit). Once a date filter is picked, every group opens, so nothing that
  // matches is hidden.
  const [opened, setOpened] = useState<Partial<Record<Task["status"], boolean>>>(
    openGroup === "open" ? { overdue: true, "due-soon": true, upcoming: true, "no-date": true }
      : openGroup === "overdue" || openGroup === "due-soon" ? { [openGroup]: true } : {});
  const [showAll, setShowAll] = useState<Partial<Record<Task["status"], boolean>>>({});
  // The group someone just opened slides open; nothing moves on page load (Nov 30, Cecilia Ye).
  const [justOpened, setJustOpened] = useState<Task["status"] | null>(null);
  // Program, State, City and Task type sit behind "More filters" so the list starts
  // higher on the page; they stay open while any of them is set (Nov 30, Cecilia Ye).
  const [moreFilters, setMoreFilters] = useState(false);
  const ROWS = 10;
  const filtered = filterTasks(tasks, filters, today);
  const error = taskFilterError(filters);
  const options = (key: "program" | "state" | "city" | "category") => [...new Set(tasks.map(t => t[key]).filter(Boolean))].sort();
  const selects = [{ key: "program", label: "Program" }, { key: "state", label: "State" }, { key: "city", label: "City" }, { key: "category", label: "Task type" }] as const;
  const presets: { value: DatePreset; label: string }[] = [
    { value: "all", label: "All dates" }, { value: "overdue", label: "Overdue" }, { value: "today", label: "Today" }, { value: "week", label: "This week" },
    { value: "month", label: "This month" }, { value: "custom", label: "Custom" },
  ];
  const dates = filters.dates || "all";
  const range = presetRange(dates, today);
  // Overdue count under the other filters, shown on its button so late work stays visible.
  const overdueCount = filterTasks(tasks, { ...filters, dates: "overdue" }, today).length;
  const choosePreset = (value: DatePreset) => setFilters(current => ({ ...current, dates: value, ...(value === "custom" ? {} : { from: "", through: "" }) }));
  const sections: { title: string; status: Task["status"]; className?: string }[] = [
    { title: "Overdue", status: "overdue", className: "section-overdue" },
    { title: "Due in the next 7 days", status: "due-soon" },
    { title: "Later", status: "upcoming" },
    { title: "No due date", status: "no-date" },
  ];
  const completed = filtered.filter(t => t.status === "done").sort((a, b) => b.completedDate.localeCompare(a.completedDate));
  const visibleOpen = filtered.filter(t => t.status !== "done");
  const dateFiltered = (filters.dates || "all") !== "all";
  const isOpen = (status: Task["status"]) => opened[status] ?? (dateFiltered || status === "due-soon");
  const toggle = (status: Task["status"]) => { setJustOpened(isOpen(status) ? null : status); setOpened(current => ({ ...current, [status]: !isOpen(status) })); };
  const placeFilters = selects.filter(({ key }) => filters[key]).length;
  const showPlaceFilters = moreFilters || placeFilters > 0;
  const anyFilter = dateFiltered || placeFilters > 0;
  const rowsOf = (status: Task["status"], items: Task[]) => showAll[status] ? items : items.slice(0, ROWS);
  return <>
    <form className="task-filters" onSubmit={event => event.preventDefault()}>
      <div className="task-filter-dates">
        <span className="task-filter-label" id="due-filter-label">Due</span>
        <div className="date-presets" role="group" aria-labelledby="due-filter-label">
          {presets.map(p => <button key={p.value} type="button" className={["date-preset", dates === p.value && "selected", p.value === "overdue" && overdueCount > 0 && "has-overdue"].filter(Boolean).join(" ")} aria-pressed={dates === p.value} onClick={() => choosePreset(p.value)}>{p.label}{p.value === "overdue" && ` (${overdueCount})`}</button>)}
        </div>
        {dates === "custom" && <span className="date-range">
          <label>From <input type="date" aria-label="Due from" value={filters.from} onChange={event => setFilters(current => ({ ...current, from: event.target.value }))} /></label>
          <label>to <input type="date" aria-label="Due through" value={filters.through} onChange={event => setFilters(current => ({ ...current, through: event.target.value }))} /></label>
        </span>}
        {range && <span className="small muted">{range.from === range.through ? formatDate(range.from) : `${formatDate(range.from)} – ${formatDate(range.through)}`}</span>}
      </div>
      <div className="task-filter-more">
        <button type="button" className="button-secondary button-small task-done-toggle" aria-expanded={showPlaceFilters} aria-controls="task-filter-row" onClick={() => setMoreFilters(value => !value)} disabled={placeFilters > 0}>
          More filters{placeFilters > 0 ? ` (${placeFilters} on)` : ""}
        </button>
        {anyFilter && <button className="button-secondary button-small task-filter-clear" type="button" onClick={() => { setFilters({ ...EMPTY_TASK_FILTERS }); setMoreFilters(false); }}>Clear filters</button>}
      </div>
      {showPlaceFilters && <div className="task-filter-row reveal" id="task-filter-row">
        {selects.map(({ key, label }) => <label key={key}>{label}<select value={filters[key]} onChange={event => setFilters(current => ({ ...current, [key]: event.target.value }))}>
          <option value="">All {key === "category" ? "task types" : key === "city" ? "cities" : `${label.toLowerCase()}s`}</option>
          {tasks.some(t => !t[key]) && <option value="__none__">{key === "category" ? "Uncategorized" : "Not set"}</option>}
          {options(key).map(value => <option key={value} value={value}>{value}</option>)}
        </select></label>)}
      </div>}
    </form>
    {error && <p className="error" role="alert">{error}</p>}
    {anyFilter && <p className="small muted" role="status">{filtered.length} of {tasks.length} {scope} match these filters ({visibleOpen.length} open, {completed.length} completed).</p>}
    {!visibleOpen.length && !error && <p className="empty">No open tasks match these filters.</p>}
    {sections.map(section => {
      const items = filtered.filter(t => t.status === section.status);
      if (!items.length) return null;
      const open = isOpen(section.status);
      return <section key={section.status} id={`group-${section.status}`} className={section.className}>
        <h3>{section.title} ({items.length}) <button type="button" className="button-secondary button-small task-done-toggle" onClick={() => toggle(section.status)} aria-expanded={open}>{open ? "Hide" : "Show"}</button></h3>
        {open && <div className={justOpened === section.status ? "group-body reveal" : "group-body"}>
          <div className="template-table-wrap"><TaskTable tasks={rowsOf(section.status, items)} today={today} showProject={showProject} /></div>
          {items.length > ROWS && <button type="button" className="button-secondary button-small show-all" onClick={() => setShowAll(current => ({ ...current, [section.status]: !current[section.status] }))}>{showAll[section.status] ? `Show the first ${ROWS}` : `Show all ${items.length}`}</button>}
        </div>}
      </section>;
    })}
    <section id="group-done" className="section-done"><h3>Done ({completed.length}) <button type="button" className="button-secondary button-small task-done-toggle" onClick={() => { setJustOpened(doneVisible ? null : "done"); setDoneVisible(value => !value); }} aria-expanded={doneVisible}>{doneVisible ? "Hide" : "Show"}</button></h3>
      {doneVisible && (completed.length ? <div className={justOpened === "done" ? "group-body reveal" : "group-body"}>
        <div className="template-table-wrap"><TaskTable tasks={rowsOf("done", completed)} today={today} showProject={showProject} /></div>
        {completed.length > ROWS && <button type="button" className="button-secondary button-small show-all" onClick={() => setShowAll(current => ({ ...current, done: !current.done }))}>{showAll.done ? `Show the first ${ROWS}` : `Show all ${completed.length}`}</button>}
      </div> : <p className="muted">No completed tasks match these filters.</p>)}
    </section>
  </>;
}
