
import { getViewer, isAssigned } from "@/lib/access";
import { DUE_SOON_DAYS, loadAppData, type Task } from "@/lib/airtable/load-app-data";
import LoadError from "../_components/load-error";
import FilteredTasks from "../_components/filtered-tasks";

export const dynamic = "force-dynamic";
export const metadata = { title: "My work" };

// My work list: one person's tasks across all active projects, earliest first.
export default async function MyWorkPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string }>;
}) {
  const { done } = await searchParams;
  const showDone = done === "1";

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


  return (
    <main>
      <h2>My work</h2>
      <p className="muted">
        {viewer.name}: open tasks assigned to you (directly, through your job title, or to everyone with your access) across all active projects, earliest first.
      </p>

      <div className="summary">
        <div className={overdue.length ? "summary-overdue" : ""}>
          <strong>{overdue.length}</strong>
          <span>Overdue</span>
        </div>
        <div>
          <strong>{dueSoon.length}</strong>
          <span>Due in {DUE_SOON_DAYS} days</span>
        </div>
        <div className="summary-open">
          <strong>{open.length}</strong>
          <span>Open in total</span>
        </div>
        <div className="summary-done">
          <strong>{completed.length}</strong>
          <span>Done</span>
        </div>
      </div>

      <FilteredTasks key={viewer.id} tasks={mine} today={data.today} showCompleted={showDone} />
    </main>
  );
}
