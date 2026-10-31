# nmu-onboarding

Onboarding Management System for No More Under (INFO 492 Team 5).

## Run locally

1. Copy `.env.example` to `.env.local` and fill in the values (never commit `.env.local`).
2. Install and start:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

In local development, use the Stage 2 link to create a Session and generate its Work records from a profile. This writes to the development Airtable base. The write endpoint stays disabled outside local development until sign-in and server-side Admin checks are implemented in Stage 4.

## Environment variables

Names only. Put values in `.env.local` (local) or Netlify (production).

- `AIRTABLE_API_KEY`
- `AIRTABLE_BASE_ID`

Use the team development Airtable base only.

## Deploy

Hosted on Netlify, auto-deployed from `main`.
