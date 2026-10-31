import "server-only";

import { fieldCount, fieldString, listAllRecords } from "./client";
import { FIELDS, TABLES } from "./ids";

export type Stage1Data = {
  templates: { id: string; name: string; status: string; stepCount: number }[];
  sessions: {
    id: string;
    name: string;
    startDate: string;
    status: string;
    template: string;
    workCount: number;
  }[];
  work: {
    id: string;
    unique: string;
    status: string;
    dueDate: string;
    owner: string;
  }[];
  users: { id: string; name: string; email: string; rights: string; status: string }[];
  stepCount: number;
};

export async function loadStage1(): Promise<Stage1Data> {
  // Sequential to stay under Airtable's ~5 requests/second limit.
  const templates = await listAllRecords(TABLES.templates);
  const sessions = await listAllRecords(TABLES.session);
  const work = await listAllRecords(TABLES.work);
  const users = await listAllRecords(TABLES.users);
  const steps = await listAllRecords(TABLES.steps);
  const userNameById = new Map(
    users.map((record) => [
      record.id,
      `${fieldString(record.fields, FIELDS.users.firstName)} ${fieldString(record.fields, FIELDS.users.lastName)}`.trim(),
    ]),
  );

  return {
    templates: templates.map((record) => ({
      id: record.id,
      name: fieldString(record.fields, FIELDS.templates.name),
      status: fieldString(record.fields, FIELDS.templates.status),
      stepCount: fieldCount(record.fields, FIELDS.templates.steps),
    })),
    sessions: sessions.map((record) => ({
      id: record.id,
      name: fieldString(record.fields, FIELDS.session.name),
      startDate: fieldString(record.fields, FIELDS.session.startDate),
      status: fieldString(record.fields, FIELDS.session.status),
      template: fieldString(record.fields, FIELDS.session.template),
      workCount: fieldCount(record.fields, FIELDS.session.work),
    })),
    work: work.map((record) => ({
      id: record.id,
      unique: fieldString(record.fields, FIELDS.work.unique),
      status: fieldString(record.fields, FIELDS.work.status),
      dueDate: fieldString(record.fields, FIELDS.work.dueDate),
      owner: Array.isArray(record.fields[FIELDS.work.owner])
        ? (record.fields[FIELDS.work.owner] as string[])
            .map((userId) => userNameById.get(userId) || "Unknown user")
            .join(", ")
        : "",
    })),
    users: users.map((record) => ({
      id: record.id,
      name: `${fieldString(record.fields, FIELDS.users.firstName)} ${fieldString(record.fields, FIELDS.users.lastName)}`.trim(),
      email: fieldString(record.fields, FIELDS.users.email),
      rights: fieldString(record.fields, FIELDS.users.rights),
      status: fieldString(record.fields, FIELDS.users.status),
    })),
    stepCount: steps.length,
  };
}
