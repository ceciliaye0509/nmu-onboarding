import Link from "next/link";

import type { Task } from "@/lib/airtable/load-app-data";
import { daysBetween, formatDate } from "@/lib/dates";

export function statusLabel(task: Task, today: string): string {
  switch (task.status) {
    case "done":
      return `Done ${formatDate(task.completedDate)}`;
    case "overdue": {
      const late = daysBetween(task.dueDate, today);
      return `Overdue by ${late} day${late === 1 ? "" : "s"}`;
    }
    case "due-soon": {
      const left = daysBetween(today, task.dueDate);
      return left === 0 ? "Due today" : `Due in ${left} day${left === 1 ? "" : "s"}`;
    }
    case "upcoming":
      return "Upcoming";
    default:
      return "No due date";
  }
}

export function StatusBadge({ task, today }: { task: Task; today: string }) {
  return <span className={`badge badge-${task.status}`}>{statusLabel(task, today)}</span>;
}

export default function TaskTable({
  tasks,
  today,
  showOwner = false,
  showProject = true,
}: {
  tasks: Task[];
  today: string;
  showOwner?: boolean;
  showProject?: boolean;
}) {
  return (
    <table>
      <thead>
        <tr>
          <th>Task</th>
          {showProject && <th>Project</th>}
          {showOwner && <th>Owner</th>}
          <th className="col-date">Due date</th>
          <th className="col-status">Status</th>
        </tr>
      </thead>
      <tbody>
        {tasks.map((task) => (
          <tr key={task.id} className={task.status === "overdue" ? "row-overdue" : ""}>
            <td>
              <Link href={`/tasks/${task.id}`}>{task.name}</Link>
              <div className="muted small">{task.stepLabel}</div>
            </td>
            {showProject && <td>{task.projectName}</td>}
            {showOwner && <td>{task.ownerNames.join(", ") || "Unassigned"}</td>}
            <td className="col-date">{formatDate(task.dueDate)}</td>
            <td className="col-status">
              <StatusBadge task={task} today={today} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
