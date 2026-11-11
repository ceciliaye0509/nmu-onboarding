# nmu-onboarding

Onboarding Management System for No More Under (INFO 492 Team 5).

## Run locally

1. Copy `.env.example` to `.env.local` and fill in the values (never commit `.env.local`).
2. Install and start:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), pick a user from **Viewing as** (top right), then use:

- `/my-work`: My work list, with program, state, city, task type and inclusive due-date filters
- `/projects`: Projects. Every active user sees every project; only Admins edit everything (others are read-only outside their own or their managed Staff's tasks)
- `/tasks/[id]`: task page (mark done, notes, link, file attachments up to 5 MB)
- `/data-check`: the Stage 1 read-only check
- `/projects/new`: create a project and its tasks from a profile (Admin only; works in local development only until sign-in is added)
- `/projects/[id]`: project tasks, notes and completion history, subject to project access. Admins can permanently delete the project and its tasks (local development only)
- `/templates`: create templates and edit, remove or reorder steps (Admin only; saving is local development only until sign-in is added)
- `/team`: Leadership's own Staff list and team tasks; Admin can manage any Leadership list. Saving is local development only.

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

Use the team development Airtable base only.

## Deploy

Hosted on Netlify, auto-deployed from `main`.
