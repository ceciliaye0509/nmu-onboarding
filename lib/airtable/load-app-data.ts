import "server-only";

import { cache } from "react";

import { addDays, chooseDueDate, isIsoDate, todayPacific } from "@/lib/dates";
import type { UserType } from "@/lib/permissions";
import { fieldIds, fieldString, listAllRecords } from "./client";
import { FIELDS, TABLES } from "./ids";

export type { UserType } from "@/lib/permissions";

// Loads everything the views need and joins it into plain objects.
// One page load reads 6 tables (about 8 requests with paging). `cache` makes
// sure the layout and the page share one load instead of reading twice.

export type AppUser = {
  id: string;
  name: string;
  email: string;
  userType: UserType;
  roleIds: string[]; // Users → Roles
  active: boolean;
};

export type Project = {
  id: string;
  name: string;
  startDate: string;
  status: string;
  templateName: string;
  driveFolder: string;
  active: boolean;
};

export type TaskStatus = "done" | "overdue" | "due-soon" | "upcoming" | "no-date";

export type Task = {
  id: string;
  name: string;
  longDescription: string;
  // Small reference for admins, e.g. "Step 15 · NonYMCA template".
  // Shown only on the task page, not in task lists.
  stepReference: string;
  projectId: string;
  projectName: string;
  projectActive: boolean;
  dueDate: string;
  completedDate: string;
  completedByName: string;
  // Task assignment (CLAUDE.md > Task assignment): people, roles and user types.
  ownerIds: string[];
  ownerNames: string[];
  assignedRoleIds: string[];
  assignedRoleNames: string[];
  assignedUserTypes: string[];
  notes: string;
  link: string;
  status: TaskStatus;
};

export type AppData = {
  today: string;
  users: AppUser[];
  projects: Project[];
  tasks: Task[];
};

// ASSUMPTION: "due soon" means due today or within the next 7 days.
// This matches the planned reminder email one week before the due date.
export const DUE_SOON_DAYS = 7;

export function toUserType(value: string): UserType {
  return value === "Admin" || value === "Leadership" || value === "Staff" ? value : "";
}

function taskStatus(dueDate: string, completedDate: string, today: string): TaskStatus {
  if (completedDate) return "done";
  if (!isIsoDate(dueDate)) return "no-date";
  if (dueDate < today) return "overdue";
  if (dueDate <= addDays(today, DUE_SOON_DAYS)) return "due-soon";
  return "upcoming";
}

export const loadAppData = cache(async (): Promise<AppData> => {
  // Sequential to stay under Airtable's ~5 requests/second limit.
  const userRecords = await listAllRecords(TABLES.users);
  const roleRecords = await listAllRecords(TABLES.roles);
  const templateRecords = await listAllRecords(TABLES.templates);
  const sessionRecords = await listAllRecords(TABLES.session);
  const stepRecords = await listAllRecords(TABLES.steps);
  const workRecords = await listAllRecords(TABLES.work);

  const today = todayPacific();
  const F = FIELDS;

  const users: AppUser[] = userRecords.map((r) => ({
    id: r.id,
    name:
      `${fieldString(r.fields, F.users.firstName)} ${fieldString(r.fields, F.users.lastName)}`.trim() ||
      "Unnamed user",
    email: fieldString(r.fields, F.users.email),
    userType: toUserType(fieldString(r.fields, F.users.rights)),
    roleIds: fieldIds(r.fields, F.users.roles),
    active: fieldString(r.fields, F.users.status) === "Active",
  }));
  const userName = new Map(users.map((u) => [u.id, u.name]));

  const roleName = new Map(roleRecords.map((r) => [r.id, fieldString(r.fields, F.roles.name)]));
  const templateName = new Map(
    templateRecords.map((r) => [r.id, fieldString(r.fields, F.templates.name)]),
  );

  const projects: Project[] = sessionRecords.map((r) => {
    const status = fieldString(r.fields, F.session.status);
    return {
      id: r.id,
      name: fieldString(r.fields, F.session.name) || "Unnamed project",
      startDate: fieldString(r.fields, F.session.startDate),
      status,
      templateName: fieldIds(r.fields, F.session.template)
        .map((id) => templateName.get(id) || "")
        .filter(Boolean)
        .join(", "),
      driveFolder: fieldString(r.fields, F.session.driveFolder),
      // ASSUMPTION (open-questions #11): a project stays active until an admin
      // sets the Session status to Complete.
      active: status !== "Complete",
    };
  });
  const projectById = new Map(projects.map((p) => [p.id, p]));

  const stepById = new Map(
    stepRecords.map((r) => [
      r.id,
      {
        name: fieldString(r.fields, F.steps.shortDescription),
        longDescription: fieldString(r.fields, F.steps.longDescription),
        number: fieldString(r.fields, F.steps.id),
        templateNames: fieldIds(r.fields, F.steps.template)
          .map((id) => templateName.get(id) || "")
          .filter(Boolean),
        days: r.fields[F.steps.days],
      },
    ]),
  );

  const tasks: Task[] = workRecords.map((r) => {
    const step = stepById.get(fieldIds(r.fields, F.work.steps)[0] || "");
    const project = projectById.get(fieldIds(r.fields, F.work.session)[0] || "");
    const completedDate = fieldString(r.fields, F.work.completedDate);

    // Due Date (Saved) first, then Day 1 − Days, then the Due Date formula.
    // See chooseDueDate in lib/dates.ts.
    const dueDate = chooseDueDate({
      saved: fieldString(r.fields, F.work.dueDateSaved),
      startDate: project?.startDate || "",
      days: step?.days,
      formula: fieldString(r.fields, F.work.dueDate),
    });

    const ownerIds = fieldIds(r.fields, F.work.owner);
    const assignedRoleIds = fieldIds(r.fields, F.work.assignedRoles);
    return {
      id: r.id,
      name: step?.name || fieldString(r.fields, F.work.taskName) || "Untitled task",
      longDescription: step?.longDescription || "",
      stepReference: step
        ? [
            step.number ? `Step ${step.number}` : "Step",
            step.templateNames.length ? `${step.templateNames.join(", ")} template` : "",
          ]
            .filter(Boolean)
            .join(" · ")
        : "One-off task",
      projectId: project?.id || "",
      projectName: project?.name || "No project",
      projectActive: project?.active ?? false,
      dueDate,
      completedDate,
      completedByName: fieldIds(r.fields, F.work.completedBy)
        .map((id) => userName.get(id) || "Unknown user")
        .join(", "),
      ownerIds,
      ownerNames: ownerIds.map((id) => userName.get(id) || "Unknown user"),
      assignedRoleIds,
      assignedRoleNames: assignedRoleIds.map((id) => roleName.get(id) || "Unknown role"),
      assignedUserTypes: fieldIds(r.fields, F.work.assignedUserType),
      notes: fieldString(r.fields, F.work.notes),
      link: fieldString(r.fields, F.work.links),
      status: taskStatus(dueDate, completedDate, today),
    };
  });

  tasks.sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));

  return { today, users, projects, tasks };
});
