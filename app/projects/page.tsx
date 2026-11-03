import { canSeeAllProjects, getViewer, hasAssignment } from "@/lib/access";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { formatDate } from "@/lib/dates";
import LoadError from "../_components/load-error";
import TaskTable from "../_components/task-table";

export const dynamic = "force-dynamic";

// All projects: every active launch at a glance, with progress and overdue tasks.
export default async function ProjectsPage() {
  let data;
  try {
    data = await loadAppData();
  } catch (error) {
    return <LoadError error={error} />;
  }

  const viewer = await getViewer(data.users);
  if (!viewer || !canSeeAllProjects(viewer)) {
    return (
      <main>
        <h2>All projects</h2>
        <p>Only Admin and Leadership users can see all projects.</p>
      </main>
    );
  }

  const active = data.projects
    .filter((p) => p.active)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const closedCount = data.projects.length - active.length;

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
      <h2>All projects</h2>
      <p className="muted">
        Every active project, earliest Day 1 first.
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
                  {r.project.name}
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
