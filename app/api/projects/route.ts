import { createRecords, fieldString, listAllRecords } from "@/lib/airtable/client";
import { FIELDS, TABLES } from "@/lib/airtable/ids";

export const dynamic = "force-dynamic";

type AirtableRow = Awaited<ReturnType<typeof listAllRecords>>[number];

function linkedIds(record: AirtableRow, fieldId: string): string[] {
  const value = record.fields[fieldId];
  return Array.isArray(value) ? value.map(String) : [];
}

function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

function isDateOnly(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export async function GET(): Promise<Response> {
  try {
    const sites = await listAllRecords(TABLES.site);
    const templates = await listAllRecords(TABLES.templates);

    return Response.json({
      sites: sites
        .map((site) => {
          const name = fieldString(site.fields, FIELDS.site.programName);
          const location = fieldString(site.fields, FIELDS.site.programLocation);
          return {
            id: site.id,
            name: location && location !== name ? `${name} — ${location}` : name,
          };
        })
        .filter((site) => site.name)
        .sort((left, right) => left.name.localeCompare(right.name)),
      templates: templates
        .map((template) => ({
          id: template.id,
          name: fieldString(template.fields, FIELDS.templates.name),
          status: fieldString(template.fields, FIELDS.templates.status),
          stepCount: linkedIds(template, FIELDS.templates.steps).length,
        }))
        .filter((template) => template.status === "Active" && template.stepCount > 0)
        .sort((left, right) => left.name.localeCompare(right.name)),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load project options.";
    return jsonError(message, 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  // Stage 2 runs locally until Stage 4 adds real user sign-in and server-side
  // Admin authorization. Never expose this write endpoint on Netlify yet.
  if (process.env.NODE_ENV !== "development") {
    return jsonError("Project creation is disabled until sign-in and Admin checks are implemented.", 403);
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return jsonError("A same-origin local request is required.", 403);
  try {
    const originUrl = new URL(origin);
    if (
      !["localhost", "127.0.0.1"].includes(originUrl.hostname) ||
      originUrl.host !== host
    ) {
      return jsonError("Project creation is available only from this local app.", 403);
    }
  } catch {
    return jsonError("A valid local request origin is required.", 403);
  }

  let input: { siteId?: unknown; templateId?: unknown; startDate?: unknown };
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonError("The request body must be a JSON object.", 400);
    }
    input = body as typeof input;
  } catch {
    return jsonError("The request body must be valid JSON.", 400);
  }

  if (
    typeof input.siteId !== "string" ||
    typeof input.templateId !== "string" ||
    !isDateOnly(input.startDate)
  ) {
    return jsonError("Choose a site, a profile, and a valid Day 1 date.", 400);
  }

  try {
    const sites = await listAllRecords(TABLES.site);
    const templates = await listAllRecords(TABLES.templates);
    const steps = await listAllRecords(TABLES.steps);
    const users = await listAllRecords(TABLES.users);
    const roles = await listAllRecords(TABLES.roles);
    const sessions = await listAllRecords(TABLES.session);
    const works = await listAllRecords(TABLES.work);

    const site = sites.find((record) => record.id === input.siteId);
    if (!site) return jsonError("That site is no longer available. Refresh and try again.", 400);

    const template = templates.find((record) => record.id === input.templateId);
    if (!template || fieldString(template.fields, FIELDS.templates.status) !== "Active") {
      return jsonError("That profile is no longer active. Refresh and try again.", 400);
    }

    const stepIds = linkedIds(template, FIELDS.templates.steps);
    if (stepIds.length === 0) {
      return jsonError("That profile has no steps and cannot generate tasks yet.", 400);
    }

    const stepById = new Map(steps.map((step) => [step.id, step]));
    const templateSteps: AirtableRow[] = [];
    for (const stepId of stepIds) {
      const step = stepById.get(stepId);
      if (!step) {
        return jsonError("The profile links to a missing Step. No records were created.", 409);
      }
      templateSteps.push(step);
    }

    const roleNames = new Map(
      roles.map((role) => [role.id, fieldString(role.fields, FIELDS.roles.name)]),
    );
    const activeUsersByRole = new Map<string, string[]>();
    for (const user of users) {
      if (fieldString(user.fields, FIELDS.users.status) !== "Active") continue;
      for (const roleId of linkedIds(user, FIELDS.users.roles)) {
        const matching = activeUsersByRole.get(roleId) ?? [];
        matching.push(user.id);
        activeUsersByRole.set(roleId, matching);
      }
    }

    // ASSUMPTION: site + profile + Day 1 identify the same project on retries;
    // the Airtable schema has no separate idempotency key.
    const matchingSessions = sessions.filter(
      (session) =>
        fieldString(session.fields, FIELDS.session.startDate) === input.startDate &&
        linkedIds(session, FIELDS.session.site).includes(input.siteId as string) &&
        linkedIds(session, FIELDS.session.template).includes(input.templateId as string),
    );
    if (matchingSessions.length > 1) {
      return jsonError("More than one matching Session already exists. No tasks were changed.", 409);
    }

    let session = matchingSessions[0];
    const sessionCreated = !session;
    if (!session) {
      const created = await createRecords(TABLES.session, [
        {
          fields: {
            [FIELDS.session.startDate]: input.startDate,
            [FIELDS.session.durationDays]: 5,
            [FIELDS.session.site]: [site.id],
            [FIELDS.session.status]: "Not started",
            [FIELDS.session.template]: [template.id],
          },
        },
      ]);
      session = created[0];
    }

    const existingWorkByStep = new Map<string, AirtableRow[]>();
    for (const work of works) {
      if (!linkedIds(work, FIELDS.work.session).includes(session.id)) continue;
      for (const stepId of linkedIds(work, FIELDS.work.steps)) {
        const existing = existingWorkByStep.get(stepId) ?? [];
        existing.push(work);
        existingWorkByStep.set(stepId, existing);
      }
    }

    if ([...existingWorkByStep.values()].some((records) => records.length > 1)) {
      return jsonError("This Session already has duplicate Step tasks. No additional tasks were created.", 409);
    }

    const pendingSteps = templateSteps.filter((step) => !existingWorkByStep.has(step.id));
    const ownerIdsForStep = (step: AirtableRow): string[] => {
      const firstRoleId = linkedIds(step, FIELDS.steps.roles)[0];
      return firstRoleId ? activeUsersByRole.get(firstRoleId) ?? [] : [];
    };
    const records = pendingSteps.map((step) => {
      const ownerIds = ownerIdsForStep(step);
      return {
        fields: {
          [FIELDS.work.steps]: [step.id],
          [FIELDS.work.session]: [session.id],
          ...(ownerIds.length > 0 ? { [FIELDS.work.owner]: ownerIds } : {}),
        },
      };
    });

    const createdWorks = await createRecords(TABLES.work, records);
    const unassigned = templateSteps
      .filter((step) => {
        const existing = existingWorkByStep.get(step.id)?.[0];
        const hasExistingOwner = existing && linkedIds(existing, FIELDS.work.owner).length > 0;
        return !hasExistingOwner && ownerIdsForStep(step).length === 0;
      })
      .map((step) => ({
        name: fieldString(step.fields, FIELDS.steps.shortDescription) || "Unnamed Step",
        role: roleNames.get(linkedIds(step, FIELDS.steps.roles)[0]) ?? "No Role listed",
      }));

    return Response.json({
      sessionId: session.id,
      sessionCreated,
      totalSteps: stepIds.length,
      tasksCreated: createdWorks.length,
      tasksAlreadyPresent: stepIds.length - pendingSteps.length,
      unassignedTasks: unassigned,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create the project.";
    return jsonError(message, 500);
  }
}
