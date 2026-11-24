# nmu-onboarding

Onboarding Management System for No More Under (INFO 492 Team 5).

## Run locally

1. Copy `.env.example` to `.env.local` and fill in the values (never commit `.env.local`).
2. Install and start:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), pick a role from **Viewing as** (top right; each role stands for one test user who holds it), then use:

- `/my-work`: My work list, with program, state, city, task type and inclusive due-date filters
- `/projects`: Projects. Every active user sees every project; only Admins edit everything (others are read-only outside their own or their managed Staff's tasks)
- `/tasks/[id]`: task page (mark done, notes, link, file attachments up to 5 MB, and "Add to Google Calendar" for open tasks with a due date, or who has the task on their calendar once calendar sync is set up)
- `/projects/new`: create a project and its tasks from a profile (Admin only, opened with **+ Create a project** on the Projects page; works in local development only until sign-in is added)
- `/projects/[id]`: project tasks, notes and completion history, subject to project access. Admins can permanently delete the project and its tasks (local development only)
- `/templates`: create templates and edit, remove or reorder steps (Admin only; saving is local development only until sign-in is added)
- `/users`: Admin only. Add users, change their email, access (user type), job titles (roles), who they report to (Staff only) and status (Active or Inactive). Nobody is deleted; an Admin cannot deactivate or change themselves, and one active Admin always remains. Below the users, Admins add, rename or delete roles (a role in use cannot be deleted). Saving is local development only.
- `/team`: Leadership's own Staff list and team tasks; Admin can manage any Leadership list. Saving is local development only.
- `/calendar`: everyone. A month calendar with each task on its due date, in the status colors; **My tasks** (the My work rule) or **Everyone** (every task in active projects). Selecting a task opens its task page.
- `/calendar/sync`: Admin only (Admin → Calendar sync). Google Calendar sync: who gets calendar events, how each person connects their calendar, and **Sync calendars now**. See [Google Calendar setup](docs/google-calendar-setup.md).

See [the template and task guide](docs/template-and-task-guide.md) for the save behavior, filters and duplicate-project flow.

The Airtable token needs read **and write** access (`data.records:read`, `data.records:write`) for marking tasks done, adding notes, creating projects and saving templates or extra tasks.

## Tests

```bash
npm test
```

Runs task generation, permissions, filtering and template isolation checks with made-up data. Tests do not call Airtable. Run `npm run build` to check the production build.

## Environment variables

Names only. Put values in `.env.local` (local) or Netlify (production).

- `AIRTABLE_API_KEY`
- `AIRTABLE_BASE_ID`
- `ALLOW_ADMIN_ON_LIVE` (optional, Netlify only): `true` turns on Admin changes on the live site while the sponsor tests. Leave it unset otherwise.
- `GOOGLE_SERVICE_ACCOUNT_JSON` (optional): the Google service account key that lets the app keep tasks on people's Google Calendars. Unset: no sync, and tasks show the manual Add to Google Calendar button.
- `GOOGLE_CALENDAR_DELEGATION` (optional): `true` once NMU's Google Workspace admin has given the service account domain-wide delegation.
- `APP_URL` (optional): the app's address for links in calendar events.

Use the team development Airtable base only.

## Deploy

Hosted on Netlify, auto-deployed from `main`.
