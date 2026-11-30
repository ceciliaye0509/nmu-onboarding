import Link from "next/link";
import { canOpenProjectsPage, canViewProject, getViewer, hasAssignment } from "@/lib/access";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { daysBetween, formatDate, isIsoDate } from "@/lib/dates";
import LoadError from "../_components/load-error";
import FilteredTasks from "../_components/filtered-tasks";
import Toast from "@/app/_components/toast";
import { plural } from "@/lib/plural";

export const dynamic = "force-dynamic";
export const metadata = { title: "Projects" };

// Projects: active launches at a glance, with progress and overdue tasks.
// Every active user (Admin, Leadership, Staff) sees every project, read-only
// outside what they may edit (Decided Nov 6, Carmen).
export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  let data;
  try {
    data = await loadAppData();
  } catch (error) {
    return <LoadError error={error} />;
  }

  const viewer = await getViewer(data.users);
  if (!viewer || !canOpenProjectsPage(viewer)) {
    return (
      <main>
        <h2>Projects</h2>
        <p>Choose an active user from the “Viewing as” menu to open the Projects page.</p>
      </main>
    );
  }

  const visible = data.projects.filter((p) => canViewProject(viewer, p.id, data.tasks, data.users));
  const visibleIds = new Set(visible.map((p) => p.id));
  const active = visible
    .filter((p) => p.active)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const closedCount = visible.length - active.length;

  const rows = active.map((project) => {
    const tasks = data.tasks.filter((t) => t.projectId === project.id);
    const done = tasks.filter((t) => t.status === "done").length;
    const overdue = tasks.filter((t) => t.status === "overdue");
    const dueSoon = tasks.filter((t) => t.status === "due-soon").length;
    // ASSUMPTION: "Unassigned" means an open task with no Owner, no Assigned
    // Roles and no Assigned User Type, so nobody sees it on My work.
    const unassigned = tasks.filter((t) => t.status !== "done" && !hasAssignment(t)).length;
    const next = tasks.find((t) => t.status === "due-soon" || t.status === "upcoming");
    const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    // How far Day 1 is, so the launches that are closest stand out (Nov 17, Cecilia Ye).
    const untilDayOne = isIsoDate(project.startDate) ? daysBetween(data.today, project.startDate) : null;
    const dayOneLabel = untilDayOne === null ? "" : untilDayOne > 0 ? `in ${plural(untilDayOne, "day")}` : untilDayOne === 0 ? "today" : `started ${plural(-untilDayOne, "day")} ago`;
    return { project, tasks, done, overdue, dueSoon, unassigned, next, percent, dayOneLabel };
  });

  return (
    <main>
      <div className="page-heading">
        <h2>Projects</h2>
        {/* Create project lives here instead of the top menu (Nov 19, Cecilia Ye). */}
        {viewer.userType === "Admin" && <Link href="/projects/new" className="button-primary">+ Create a project</Link>}
      </div>
      {deleted === "1" && <Toast>Project and its tasks deleted.</Toast>}
      {/* One sentence (Nov 29, Carmen). */}
      <p className="muted">
        Every active project, earliest Day 1 first{closedCount > 0 && ` (${plural(closedCount, "completed project")} ${closedCount === 1 ? "is" : "are"} hidden)`}.
      </p>

      {rows.length === 0 ? (
        // Empty state: one sentence, and the Create button for Admins (Nov 29, Carmen).
        <div className="empty projects-empty">
          <p>There are no active projects yet.</p>
          {viewer.userType === "Admin" && <Link href="/projects/new" className="button-primary">+ Create a project</Link>}
        </div>
      ) : (
        <table className="projects-table">
          <thead>
            <tr>
              <th>Project</th>
              <th className="col-date">Day 1</th>
              <th>Progress</th>
              <th>Needs attention</th>
              <th>Next due</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              // Venue on top, "City, ST · template" underneath; the date is already in Day 1 (Nov 19, Cecilia Ye).
              const place = [r.project.city, r.project.state].filter(Boolean).join(", ");
              const details = [place, r.project.templateName].filter(Boolean).join(" · ");
              // The whole row opens the project: the venue link stretches over it (CSS),
              // so keyboard users still Tab to a real link (Nov 29, Carmen).
              return (
                <tr key={r.project.id} className={r.overdue.length ? "row-overdue" : undefined}>
                  <td>
                    <Link href={`/projects/${r.project.id}`} className="project-title">
                      {r.project.program || r.project.name}
                    </Link>
                    {details && <div className="muted small">{details}</div>}
                    {r.project.driveFolder && (
                      <div className="small">
                        <a href={r.project.driveFolder} target="_blank" rel="noreferrer">
                          Drive folder
                        </a>
                      </div>
                    )}
                  </td>
                  <td className="col-date">
                    {formatDate(r.project.startDate)}
                    {r.dayOneLabel && <div className="muted small">{r.dayOneLabel}</div>}
                  </td>
                  <td>
                    <div className="progress" aria-label={`${r.percent}% done`}>
                      <div style={{ width: `${r.percent}%` }} />
                    </div>
                    <span className="small">
                      {r.done} of {r.tasks.length} done ({r.percent}%)
                    </span>
                    {r.unassigned > 0 && <div className="muted small">{r.unassigned} unassigned</div>}
                  </td>
                  <td>
                    {r.overdue.length > 0 ? (
                      <Link href={`/projects/${r.project.id}?show=overdue`} className="text-overdue">
                        {r.overdue.length} overdue
                      </Link>
                    ) : (
                      <span className="muted">Nothing overdue</span>
                    )}
                    {r.dueSoon > 0 && <div className="muted small">{r.dueSoon} due in 7 days</div>}
                  </td>
                  <td>
                    {r.next ? (
                      <>
                        {r.next.name}
                        <div className="muted small">{formatDate(r.next.dueDate)}</div>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {rows.length > 0 && <details className="fold">
        <summary>All tasks — everyone, every project <span className="muted small">Filter by date, place or task type</span></summary>
        <FilteredTasks key={viewer.id} tasks={data.tasks.filter(t => t.projectActive && visibleIds.has(t.projectId))} today={data.today} scope="tasks across your active projects" />
      </details>}
    </main>
  );
}
