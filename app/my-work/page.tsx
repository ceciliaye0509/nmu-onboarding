import Link from "next/link";
import { canOpenProjectsPage, canViewProject, getViewer, isAssigned } from "@/lib/access";
import { DUE_SOON_DAYS, loadAppData, type Task } from "@/lib/airtable/load-app-data";
import { formatDate } from "@/lib/dates";
import { firstName, greeting, hourPacific, longDate, nextLaunches, workSummary } from "@/lib/my-work-home";
import { plural } from "@/lib/plural";
import { projectLabel } from "@/lib/project-label";
import LoadError from "../_components/load-error";
import FilteredTasks, { type OpenGroup } from "../_components/filtered-tasks";

export const dynamic = "force-dynamic";
export const metadata = { title: "My work" };

// My work list: one person's tasks across all active projects, earliest first.
export default async function MyWorkPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; open?: string }>;
}) {
  const { done, open: openParam } = await searchParams;
  const showDone = done === "1";
  // A number at the top was clicked: open that task group (Nov 30, Yurun).
  const groups: OpenGroup[] = ["overdue", "due-soon", "open", "done"];
  const openGroup = groups.find((g) => g === openParam);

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
        <h2>My work</h2>
        <p>Choose who you are from the “Viewing as” menu at the top right.</p>
        <p className="muted small">
          This menu is temporary. Google sign-in will replace it.
        </p>
      </main>
    );
  }

  // CLAUDE.md > Task assignment, rules 2 and 4: a task is on this list if the
  // viewer is an Owner, holds one of its Assigned Roles, or has one of its
  // Assigned User Types. Admins only see tasks assigned to them here, not every task.
  const mine = data.tasks.filter((t) => t.projectActive && isAssigned(viewer, t));
  const open = mine.filter((t) => t.status !== "done");
  const byStatus = (s: Task["status"]) => open.filter((t) => t.status === s);
  const overdue = byStatus("overdue");
  const dueSoon = byStatus("due-soon");
  const completed = mine
    .filter((t) => t.status === "done")
    .sort((a, b) => b.completedDate.localeCompare(a.completedDate));
  // "Open in total" jumps to the first group that has tasks.
  const firstOpen = (["overdue", "due-soon", "upcoming", "no-date"] as const).find((s) => open.some((t) => t.status === s));

  // Next launches: active projects whose Day 1 is today or later (lib/my-work-home.ts).
  const launches = nextLaunches(
    data.projects.filter((p) => canViewProject(viewer, p.id, data.tasks, data.users)),
    data.tasks, data.today,
  );

  const nextLaunch = launches[0];

  // Each number opens its task group; a zero stays plain text, since there is nothing to open.
  const numbers = [
    { key: "overdue", count: overdue.length, label: "Overdue", className: overdue.length ? "summary-overdue" : "", target: "group-overdue" },
    { key: "due-soon", count: dueSoon.length, label: `Due in ${DUE_SOON_DAYS} days`, className: "", target: "group-due-soon" },
    { key: "open", count: open.length, label: "Open in total", className: "summary-open", target: firstOpen ? `group-${firstOpen}` : "" },
    { key: "done", count: completed.length, label: "Done", className: "summary-done", target: "group-done" },
  ];

  return (
    <main>
      {/* Welcome area (Nov 30, Cecilia Ye): greeting, what needs attention, and a countdown to the next launch. */}
      <section className="home-hero">
        <div className="home-hero-main">
          <p className="eyebrow">My work · {longDate(data.today)}</p>
          <h2 className="title-name home-greeting">{greeting(hourPacific())}{firstName(viewer.name) ? `, ${firstName(viewer.name)}` : ""}.</h2>
          <p className="home-summary">{workSummary(overdue.length, dueSoon.length, DUE_SOON_DAYS)}</p>
          <div className="summary">
            {numbers.map((n) => (
              <div key={n.key} className={n.className}>
                {n.count > 0 && n.target ? (
                  <Link href={`/my-work?open=${n.key}#${n.target}`} className="summary-link">
                    <strong>{n.count}</strong>
                    <span>{n.label}</span>
                  </Link>
                ) : (
                  <>
                    <strong>{n.count}</strong>
                    <span>{n.label}</span>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="home-next-col">
          {nextLaunch ? (
            <Link href={`/projects/${nextLaunch.project.id}`} className="home-next" title={nextLaunch.project.name}>
              <span className="eyebrow">Next launch</span>
              <span className="home-next-name">{projectLabel(nextLaunch.project)}</span>
              <span className="home-countdown">{nextLaunch.daysAway === 0 ? "Starts today" : nextLaunch.daysAway === 1 ? "Starts tomorrow" : `Starts in ${nextLaunch.daysAway} days`}</span>
              <span className="muted small">{[nextLaunch.project.city && `${nextLaunch.project.city}, ${nextLaunch.project.state}`, `Day 1 ${formatDate(nextLaunch.project.startDate)}`].filter(Boolean).join(" · ")}</span>
              <span className="progress" aria-label={`${nextLaunch.total ? Math.round((nextLaunch.done / nextLaunch.total) * 100) : 0}% done`}>
                <span style={{ width: `${nextLaunch.total ? Math.round((nextLaunch.done / nextLaunch.total) * 100) : 0}%` }} />
              </span>
              <span className="small">{nextLaunch.done} of {plural(nextLaunch.total, "task")} done</span>
            </Link>
          ) : (
            <p className="home-next muted small"><span className="eyebrow">Next launch</span>No project has a Day 1 coming up.</p>
          )}
          {/* The other launches are on the Projects page (Nov 30, Cecilia Ye: the table here repeated it). */}
          {canOpenProjectsPage(viewer) && <p className="small home-all-projects"><Link href="/projects">See all projects</Link></p>}
        </div>
      </section>

      <FilteredTasks key={`${viewer.id}:${openGroup || ""}`} tasks={mine} today={data.today} showCompleted={showDone} openGroup={openGroup} />
    </main>
  );
}
