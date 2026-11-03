import Link from "next/link";

import { getViewer, isAssigned } from "@/lib/access";
import { DUE_SOON_DAYS, loadAppData, type Task } from "@/lib/airtable/load-app-data";
import LoadError from "../_components/load-error";
import TaskTable from "../_components/task-table";

export const dynamic = "force-dynamic";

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
  const upcoming = byStatus("upcoming");
  const noDate = byStatus("no-date");
  const completed = mine
    .filter((t) => t.status === "done")
    .sort((a, b) => b.completedDate.localeCompare(a.completedDate));

  const sections: { title: string; tasks: Task[]; className?: string }[] = [
    { title: "Overdue", tasks: overdue, className: "section-overdue" },
    { title: `Due in the next ${DUE_SOON_DAYS} days`, tasks: dueSoon },
    { title: "Later", tasks: upcoming },
    { title: "No due date", tasks: noDate },
  ];

  return (
    <main>
      <h2>My work: {viewer.name}</h2>
      <p className="muted">
        Open tasks assigned to you (directly, through your role or your user type) across all active projects, earliest first.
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
        <div>
          <strong>{open.length}</strong>
          <span>Open in total</span>
        </div>
        <div>
          <strong>{completed.length}</strong>
          <span>Done</span>
        </div>
      </div>

      {open.length === 0 && (
        <p className="empty">You have no open tasks in active projects.</p>
      )}

      {sections
        .filter((s) => s.tasks.length > 0)
        .map((s) => (
          <section key={s.title} className={s.className}>
            <h3>
              {s.title} ({s.tasks.length})
            </h3>
            <TaskTable tasks={s.tasks} today={data.today} />
          </section>
        ))}

      <section>
        <h3>
          Done ({completed.length}){" "}
          <Link className="small" href={showDone ? "/my-work" : "/my-work?done=1"}>
            {showDone ? "Hide" : "Show"}
          </Link>
        </h3>
        {showDone && completed.length > 0 && (
          <TaskTable tasks={completed} today={data.today} />
        )}
      </section>
    </main>
  );
}
