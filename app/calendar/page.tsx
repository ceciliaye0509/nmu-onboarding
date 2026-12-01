import { projectLabel } from "@/lib/project-label";
import Link from "next/link";

import { canViewTask, getViewer, isAssigned } from "@/lib/access";
import { loadAppData, type Task } from "@/lib/airtable/load-app-data";
import { isIsoDate } from "@/lib/dates";
import { formatDate } from "@/lib/dates";
import { chooseMonth, dayOnesByDay, monthTitle, monthWeeks, shiftMonth, tasksByDay, weekLoad } from "@/lib/month-calendar";
import { plural } from "@/lib/plural";
import LoadError from "../_components/load-error";
import { assignedToLabel, statusLabel } from "../_components/task-table";
import ProjectPicker from "./project-picker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calendar" };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// A day shows this many tasks; the rest open with "+N more".
const SHOWN_PER_DAY = 4;

type Who = "mine" | "everyone";

function calendarHref(month: string, who: Who, project = ""): string {
  return `/calendar?month=${month}${who === "everyone" ? "&who=everyone" : ""}${project ? `&project=${encodeURIComponent(project)}` : ""}`;
}

// A small swim ring, the same as the browser-tab icon (app/icon.svg), marks Day 1.
function SwimRing() {
  return (
    <svg className="cal-ring" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" fill="none" stroke="var(--navy)" strokeWidth="3" />
      <circle cx="8" cy="8" r="5.5" fill="none" stroke="var(--sky)" strokeWidth="3" strokeDasharray="4.32 4.32" transform="rotate(-22 8 8)" />
    </svg>
  );
}

// Month calendar (Nov 24, Bonnie). Everyone can open it. Each task sits on its due
// date in the same status colors as the badges elsewhere (red = overdue, green =
// done); selecting a task opens its task page. "My tasks" uses the My work rule
// (CLAUDE.md > Task assignment); "Everyone" shows every task in active projects,
// which everyone may already see read-only (CLAUDE.md > Project visibility).
// The Admin's Google Calendar sync page is at /calendar/sync.
export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; who?: string; project?: string }>;
}) {
  const { month: requestedMonth, who: requestedWho, project: requestedProject } = await searchParams;

  let data;
  try {
    data = await loadAppData();
  } catch (error) {
    return <LoadError error={error} />;
  }

  const viewer = await getViewer(data.users);
  if (!viewer) {
    return (
      <main>
        <h2>Calendar</h2>
        <p>Choose who you are from the “Viewing as” menu at the top right.</p>
        <p className="muted small">This menu is temporary. Google sign-in will replace it.</p>
      </main>
    );
  }

  const who: Who = requestedWho === "everyone" ? "everyone" : "mine";
  const month = chooseMonth(requestedMonth, data.today);
  const thisMonth = data.today.slice(0, 7);
  const weeks = monthWeeks(month);
  const whoseTasks = data.tasks.filter((t) =>
    t.projectActive && (who === "everyone" ? canViewTask(viewer, t, data.tasks, data.users) : isAssigned(viewer, t)));
  // Projects to pick from: every active project in Everyone, the ones with your tasks in My tasks.
  const pickable = data.projects
    .filter((p) => p.active && (who === "everyone" || whoseTasks.some((t) => t.projectId === p.id)))
    .map((p) => ({ id: p.id, label: projectLabel(p), startDate: p.startDate }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const project = pickable.find((p) => p.id === requestedProject)?.id || "";
  const tasks = project ? whoseTasks.filter((t) => t.projectId === project) : whoseTasks;
  const byDay = tasksByDay(tasks, weeks[0][0], weeks[weeks.length - 1][6]);
  const dayOnes = dayOnesByDay(project ? pickable.filter((p) => p.id === project) : pickable, weeks[0][0], weeks[weeks.length - 1][6]);
  const dueThisMonth = tasks.filter((t) => t.dueDate.startsWith(month)).length;
  const withoutDate = tasks.filter((t) => !isIsoDate(t.dueDate)).length;

  const taskLink = (task: Task) => (
    <li key={task.id}>
      <Link
        href={`/tasks/${task.id}`}
        className={`cal-task badge-${task.status}`}
        title={`${task.name}\n${projectLabel(task)} · ${assignedToLabel(task)} · ${statusLabel(task, data.today)}`}
      >
        {task.status === "done" && <span aria-hidden="true">✓ </span>}
        <span className="cal-task-name">{task.name}</span>
        {project
          ? <span className="cal-sr"> ({statusLabel(task, data.today)})</span>
          : <span className="cal-task-project"><span className="cal-sr">, {statusLabel(task, data.today)}, </span>{projectLabel(task)}</span>}
      </Link>
    </li>
  );

  return (
    <main className="cal-page">
      <h2>Calendar</h2>
      <p className="muted">
        {project ? `${pickable.find((p) => p.id === project)!.label} only. ` : ""}
        {who === "everyone"
          ? "Every task in active projects, on its due date."
          : `${viewer.name}: tasks assigned to you (directly, through your job title, or to everyone with your access), on their due dates.`}
        {" "}Select a task to open it.
      </p>

      <div className="cal-toolbar">
        <div className="cal-filters">
        <div className="cal-switch" role="group" aria-label="Whose tasks">
          <Link href={calendarHref(month, "mine", project)} aria-current={who === "mine" ? "true" : undefined}>My tasks</Link>
          <Link href={calendarHref(month, "everyone", project)} aria-current={who === "everyone" ? "true" : undefined}>Everyone</Link>
        </div>
        {pickable.length > 1 && <ProjectPicker projects={pickable} value={project} baseHref={calendarHref(month, who)} />}
        </div>
        <div className="cal-month-nav">
          <Link href={calendarHref(shiftMonth(month, -1), who, project)} className="button-secondary button-small" aria-label="Previous month">‹</Link>
          <h3 className="cal-month" aria-live="polite">{monthTitle(month)}</h3>
          <Link href={calendarHref(shiftMonth(month, 1), who, project)} className="button-secondary button-small" aria-label="Next month">›</Link>
          {month !== thisMonth && <Link href={calendarHref(thisMonth, who, project)} className="button-secondary button-small">Today</Link>}
        </div>
      </div>

      <p className="cal-summary">
        <span>{plural(dueThisMonth, "task")} due in {monthTitle(month).split(" ")[0]}</span>
        <span className="cal-legend" aria-label="Colors">
          <span className="badge badge-overdue">Overdue</span>
          <span className="badge badge-due-soon">Due in 7 days</span>
          <span className="badge badge-upcoming">Upcoming</span>
          <span className="badge badge-done">Done</span>
          <span className="cal-legend-dayone"><SwimRing />Day 1</span>
        </span>
      </p>

      <div className="cal-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => <span key={day}>{day.slice(0, 3)}</span>)}
      </div>
      <ol className="cal-grid" aria-label={monthTitle(month)}>
        {weeks.flatMap((week) => {
          // Busy week (Nov 30, Cecilia Ye): a line across the week when many open tasks
          // are due in it, so a crunch across launches shows up before it arrives.
          const load = weekLoad(tasks, week[0], data.today);
          const launches = week.flatMap((date) => dayOnes.get(date) || []);
          const note = load.busy ? (
            <li key={`busy-${week[0]}`} className="cal-busy-note">
              <strong>Busy week</strong> · {plural(load.open, "open task")} due
              {load.projects > 1 ? ` across ${load.projects} projects` : ""}
              {launches.length > 0 ? ` · Day 1: ${launches.map((p) => p.label).join(", ")}` : ""}
            </li>
          ) : null;
          return [note, ...week.map((date, index) => {
          const dayTasks = byDay.get(date) || [];
          const [, m, d] = date.split("-").map(Number);
          const classes = [
            "cal-day",
            date.startsWith(month) ? "" : "cal-outside",
            date === data.today ? "cal-today" : "",
            dayTasks.length || dayOnes.has(date) ? "" : "cal-empty",
            load.busy ? "cal-busy" : "",
          ].filter(Boolean).join(" ");
          return (
            <li key={date} className={classes} aria-current={date === data.today ? "date" : undefined}>
              <div className="cal-date">
                <span className="cal-date-num" aria-hidden="true">{d === 1 ? `${MONTHS_SHORT[m - 1]} 1` : d}</span>
                <span className="cal-date-full">
                  {WEEKDAYS[index % 7]}, {MONTHS_SHORT[m - 1]} {d}
                  {date === data.today && " · Today"}
                </span>
              </div>
              {(dayOnes.get(date) || []).map((p) => (
                <Link key={p.id} href={`/projects/${p.id}`} className="cal-dayone" title={`Day 1 of ${p.label}, ${formatDate(p.startDate)}`}>
                  <SwimRing />Day 1{project ? "" : <> · {p.label}</>}
                </Link>
              ))}
              {dayTasks.length > 0 && <ul className="cal-tasks">{dayTasks.slice(0, SHOWN_PER_DAY).map(taskLink)}</ul>}
              {dayTasks.length > SHOWN_PER_DAY && (
                <details className="cal-more">
                  <summary>+{dayTasks.length - SHOWN_PER_DAY} more</summary>
                  <ul className="cal-tasks">{dayTasks.slice(SHOWN_PER_DAY).map(taskLink)}</ul>
                </details>
              )}
            </li>
          );
          })];
        })}
      </ol>
      {dueThisMonth === 0 && (
        <p className="cal-none muted">
          No {who === "mine" ? "tasks of yours are" : "tasks are"} due in {monthTitle(month)}.
        </p>
      )}

      {withoutDate > 0 && (
        <p className="muted small">
          {plural(withoutDate, "task")} {withoutDate === 1 ? "has" : "have"} no due date and {withoutDate === 1 ? "is" : "are"} not on the calendar.
          {who === "mine" ? <> See <Link href="/my-work">My work</Link>.</> : null}
        </p>
      )}
    </main>
  );
}
