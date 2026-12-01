import "server-only";

import { cache } from "react";

import { readAttachments, type Attachment } from "@/lib/attachments";
import { addDays, chooseDueDate, isIsoDate, todayPacific } from "@/lib/dates";
import type { UserType } from "@/lib/permissions";
import { fieldIds, fieldString, listAllRecords, listPageRecords, type AirtableRecord } from "./client";
import { FIELDS, TABLES } from "./ids";

export type { UserType } from "@/lib/permissions";

// Loads everything the views need and joins it into plain objects.
// One page load reads 7 tables (plus paging). `cache` makes
// sure the layout and the page share one load instead of reading twice.

export type AppUser = {
  id: string;
  name: string;
  firstName: string; // Users → First Name (for the Users page)
  lastName: string; // Users → Last Name
  email: string;
  userType: UserType;
  roleIds: string[]; // Users → Roles
  active: boolean;
  managedByIds: string[];
};

export type Project = {
  id: string;
  name: string;
  startDate: string;
  status: string;
  templateName: string;
  driveFolder: string;
  active: boolean;
  program: string;
  state: string;
  city: string;
};

export type TaskStatus = "done" | "overdue" | "due-soon" | "upcoming" | "no-date";

export type Task = {
  id: string;
  name: string;
  longDescription: string;
  // Small reference for admins, e.g. "Step 15 · NonYMCA template".
  // Shown only on the task page, not in task lists.
  stepReference: string;
  stepId: string; // Work → Step link ("" for one-off tasks); matches the same step across projects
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
  program: string;
  state: string;
  city: string;
  category: string;
  notes: string;
  link: string;
  attachments: Attachment[]; // Work → Attachments
  status: TaskStatus;
};

export type AppData = {
  today: string;
  users: AppUser[];
  roles: { id: string; name: string }[]; // Roles table, for the temporary role-based "Viewing as" menu
  projects: Project[];
  tasks: Task[];
};

// ASSUMPTION: "due soon" means due today or within the next 7 days.
// This matches the planned reminder email one week before the due date.
export const DUE_SOON_DAYS = 7;

export function toUserType(value: string): UserType {
  return value === "Admin" || value === "Leadership" || value === "Staff" ? value : "";
}

export function toAppUser(r: AirtableRecord): AppUser {
  const U = FIELDS.users;
  return {
    id: r.id,
    name: `${fieldString(r.fields, U.firstName)} ${fieldString(r.fields, U.lastName)}`.trim() || "Unnamed user",
    firstName: fieldString(r.fields, U.firstName),
    lastName: fieldString(r.fields, U.lastName),
    email: fieldString(r.fields, U.email),
    userType: toUserType(fieldString(r.fields, U.rights)),
    roleIds: fieldIds(r.fields, U.roles),
    active: fieldString(r.fields, U.status) === "Active",
    managedByIds: fieldIds(r.fields, U.managedBy),
  };
}

function taskStatus(dueDate: string, completedDate: string, today: string): TaskStatus {
  if (completedDate) return "done";
  if (!isIsoDate(dueDate)) return "no-date";
  if (dueDate < today) return "overdue";
  if (dueDate <= addDays(today, DUE_SOON_DAYS)) return "due-soon";
  return "upcoming";
}

async function readAppData(read: (tableId: string) => Promise<AirtableRecord[]>): Promise<AppData> {
  // Sequential to stay under Airtable's ~5 requests/second limit.
  const userRecords = await read(TABLES.users);
  const roleRecords = await read(TABLES.roles);
  const templateRecords = await read(TABLES.templates);
  const sessionRecords = await read(TABLES.session);
  const stepRecords = await read(TABLES.steps);
  const workRecords = await read(TABLES.work);

  const siteRecords = await read(TABLES.site);
  const siteById = new Map(siteRecords.map(r => [r.id, r]));
  const today = todayPacific();
  const F = FIELDS;

  const roleName = new Map(roleRecords.map((r) => [r.id, fieldString(r.fields, F.roles.name)]));
  // Everyone active sees every project (NMU, Nov 6), so no role-specific flag is needed.
  const users: AppUser[] = userRecords.map(toAppUser);
  const userName = new Map(users.map((u) => [u.id, u.name]));
  const templateName = new Map(
    templateRecords.map((r) => [r.id, fieldString(r.fields, F.templates.name)]),
  );

  const projects: Project[] = sessionRecords.map((r) => {
    const status = fieldString(r.fields, F.session.status);
    const site = siteById.get(fieldIds(r.fields, F.session.site)[0] || "");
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
      program: site ? fieldString(site.fields, F.site.programName) : "",
      state: site ? fieldString(site.fields, F.site.state) : "",
      city: site ? fieldString(site.fields, F.site.city) : "",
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
        category: fieldString(r.fields, F.steps.category),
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
      name: fieldString(r.fields, F.work.taskName) || step?.name || "Untitled task",
      longDescription: step?.longDescription || "",
      stepReference: step
        ? [
            step.number ? `Step ${step.number}` : "Step",
            step.templateNames.length ? `${step.templateNames.join(", ")} template` : project?.templateName ? `${project.templateName} template` : "",
          ]
            .filter(Boolean)
            .join(" · ")
        : "One-off task",
      stepId: fieldIds(r.fields, F.work.steps)[0] || "",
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
      assignedRoleNames: assignedRoleIds.map((id) => roleName.get(id) || "Unknown job title"),
      assignedUserTypes: fieldIds(r.fields, F.work.assignedUserType),
      program: project?.program || "",
      state: project?.state || "",
      city: project?.city || "",
      category: fieldString(r.fields, F.work.category) || step?.category || "",
      notes: fieldString(r.fields, F.work.notes),
      link: fieldString(r.fields, F.work.links),
      attachments: readAttachments(r.fields[F.work.attachments]),
      status: taskStatus(dueDate, completedDate, today),
    };
  });

  tasks.sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));

  const roles = roleRecords.map((r) => ({ id: r.id, name: roleName.get(r.id) || "Unnamed job title" }));
  return { today, users, roles, projects, tasks };
}

export const loadAppData = cache((): Promise<AppData> => readAppData(listPageRecords));

/**
 * Same data, read straight from Airtable with no kept copies. For background
 * work that runs after a change (the Google Calendar sync), which must see the
 * change it follows.
 */
export function loadAppDataFresh(): Promise<AppData> {
  return readAppData(listAllRecords);
}
