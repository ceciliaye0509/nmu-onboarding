import Link from "next/link";
import { projectLabel } from "@/lib/project-label";

import type { Task } from "@/lib/airtable/load-app-data";
import { daysBetween, formatDate } from "@/lib/dates";

/**
 * Everyone a task is assigned to: people (Owner), then roles (Assigned Roles),
 * then user types (Assigned User Type). See CLAUDE.md > Task assignment.
 * Access groups show as "All Staff" etc. so they are not mistaken for job titles.
 */
export function assignedToLabel(task: Task): string {
  const parts = [
    ...task.ownerNames,
    ...task.assignedRoleNames,
    ...task.assignedUserTypes.map((type) => `All ${type}`),
  ];
  return parts.join(", ") || "Unassigned";
}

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
  showProject = true,
}: {
  tasks: Task[];
  today: string;
  showProject?: boolean;
}) {
  return (
    <table>
      <thead>
        <tr>
          <th>Task</th>
          {showProject && <th>Project</th>}
          <th>Assigned to</th>
          <th>Task type</th>
          <th className="col-date">Due date</th>
          <th className="col-status">Status</th>
        </tr>
      </thead>
      <tbody>
        {tasks.map((task) => (
          <tr key={task.id} className={task.status === "overdue" ? "row-overdue" : ""}>
            <td>
              <Link href={`/tasks/${task.id}`}>{task.name}</Link>
            </td>
            {showProject && <td>{task.projectId ? <Link href={`/projects/${task.projectId}`} title={task.projectName}>{projectLabel(task)}</Link> : projectLabel(task)}</td>}
            <td>{assignedToLabel(task)}</td>
            <td>{task.category || "Uncategorized"}</td>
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
