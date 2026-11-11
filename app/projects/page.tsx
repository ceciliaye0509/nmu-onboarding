import Link from "next/link";
import { canOpenProjectsPage, canViewProject, getViewer, hasAssignment } from "@/lib/access";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { formatDate } from "@/lib/dates";
import LoadError from "../_components/load-error";
import TaskTable from "../_components/task-table";
import FilteredTasks from "../_components/filtered-tasks";

export const dynamic = "force-dynamic";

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
        <p>Your account does not have access. Sign out and sign in with the Google account on the NMU Onboarding user list.</p>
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
    return { project, tasks, done, overdue, dueSoon, unassigned, next, percent };
  });

  return (
    <main>
      <h2>Projects</h2>
      {deleted === "1" && <p className="notice" role="status">Project and its tasks deleted.</p>}
      <p className="muted">
        Every active project, earliest Day 1 first.
        {viewer.userType !== "Admin" && " You can read everything here, but you can only change tasks you are allowed to edit."}
        {closedCount > 0 && ` ${closedCount} completed project(s) are hidden.`}
      </p>

      {rows.length === 0 ? (
        <p className="empty">There are no active projects.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Project</th>
              <th>Profile</th>
              <th className="col-date">Day 1</th>
              <th>Progress</th>
              <th className="num">Overdue</th>
              <th className="num">Due in 7 days</th>
              <th className="num">Unassigned</th>
              <th>Next due</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.project.id}>
                <td>
                  <Link href={`/projects/${r.project.id}`}>{r.project.name}</Link>
                  {r.project.driveFolder && (
                    <div className="small">
                      <a href={r.project.driveFolder} target="_blank" rel="noreferrer">
                        Drive folder
                      </a>
                    </div>
                  )}
                </td>
                <td>{r.project.templateName || "—"}</td>
                <td className="col-date">{formatDate(r.project.startDate)}</td>
                <td>
                  <div className="progress" aria-label={`${r.percent}% done`}>
                    <div style={{ width: `${r.percent}%` }} />
                  </div>
                  <span className="small">
                    {r.done} of {r.tasks.length} done ({r.percent}%)
                  </span>
                </td>
                <td className={`num ${r.overdue.length ? "text-overdue" : ""}`}>
                  {r.overdue.length}
                </td>
                <td className="num">{r.dueSoon}</td>
                <td className="num">{r.unassigned}</td>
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
            ))}
          </tbody>
        </table>
      )}

      {rows.length > 0 && <details className="overdue-details">
        <summary>Browse and filter project tasks</summary>
        <FilteredTasks key={viewer.id} tasks={data.tasks.filter(t => t.projectActive && visibleIds.has(t.projectId))} today={data.today} scope="tasks across your active projects" />
      </details>}
      {rows
        .filter((r) => r.overdue.length > 0)
        .map((r) => (
          <details key={r.project.id} className="overdue-details">
            <summary>
              {r.project.name}: {r.overdue.length} overdue task(s)
            </summary>
            <TaskTable tasks={r.overdue} today={data.today} showProject={false} />
          </details>
        ))}
    </main>
  );
}
