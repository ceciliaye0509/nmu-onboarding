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

- `/my-work`: My work list
- `/projects`: All projects (Admin and Leadership)
- `/tasks/[id]`: task page (mark done, notes, link)
- `/data-check`: the Stage 1 read-only check

The Airtable token needs read **and write** access (`data.records:read`, `data.records:write`) for marking tasks done and adding notes.

## Environment variables

Names only. Put values in `.env.local` (local) or Netlify (production).

- `AIRTABLE_API_KEY`
- `AIRTABLE_BASE_ID`

Use the team development Airtable base only.

## Deploy

Hosted on Netlify, auto-deployed from `main`.
