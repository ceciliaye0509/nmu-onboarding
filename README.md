# NMU Onboarding

A web app that plans each new No More Under (NMU) Swim Safely site. An Admin picks a task template (for example NonYMCA, 141 steps) and the program's Day 1. The app then creates every task with a due date and the job titles responsible for it. Staff see their own work list, everyone can see every launch, and tasks appear on people's Google Calendars with email reminders.

Built by UW iSchool INFO 492 Team 5 (Bonnie Zhang, Cecilia Ye, Yurun Wang, Carmen Liu), autumn 2026, for NMU to run and maintain on its own accounts.

- **How it is built:** [Architecture](#how-it-is-built)
- **How we built it with AI:** [AI tools and rules](#how-we-built-it-with-ai)
- **Deploy it on your own accounts:** [Deploy from nothing](#deploy-from-nothing)
- **Work on the code:** [Run locally](#run-locally), [Tests](#tests), [Where things are](#where-things-are)
- Other documents:
  - [Sponsor handoff](docs/sponsor-handoff.md): accounts, costs, support, security
  - [Testing one-pager](docs/testing.md)
  - [Google sign-in setup](docs/google-sign-in-setup.md)
  - [Google Calendar setup](docs/google-calendar-setup.md)
  - [Airtable data model](docs/data-model.md)
  - [Template and task guide](docs/template-and-task-guide.md)

## How it is built

```mermaid
flowchart LR
  B[Browser] -->|pages and form saves| N[Next.js app on Netlify]
  N -->|Sign in with Google| G[Google sign-in]
  N -->|read and write records, server only| A[(Airtable base)]
  N -->|create and update task events| C[Google Calendar API]
  C -->|email reminders| P[Each person's Google Calendar]
```

| Part | What we use | Where in the code |
|---|---|---|
| Front end | Next.js 15 (App Router), React 19, TypeScript. Plain CSS in one file with NMU's colors; fonts are stored in the repo. No UI library. | `app/` (one folder per page), `app/globals.css`, `app/_components/` |
| Back end | The same Next.js app. Pages are rendered on the server, and every save is a **server action** that checks permissions before it writes. On Netlify these run as Netlify Functions; nothing else runs on a server. | `app/**/actions.ts`, `lib/` |
| Sign-in | Google sign-in with next-auth 4.24.15. Google proves who someone is; the Airtable **Users** table decides whether they may come in and what they may do. `middleware.ts` sends anyone not signed in to `/login`. | `lib/auth-options.ts`, `lib/sign-in.ts`, `lib/access.ts`, `middleware.ts` |
| Database | **Airtable is the only database.** The app reads and writes it through the Airtable REST API, from the server only (the token never reaches the browser). Tables and fields are referred to by ID. Reference tables are kept for up to 5 minutes and tasks for 30 seconds, to keep pages fast; every save through the app clears them. | `lib/airtable/client.ts`, `lib/airtable/ids.ts`, [data model](docs/data-model.md) |
| Business rules | Plain TypeScript functions with no Airtable or Google calls, each with tests: due dates from Day 1, permissions, task assignment, filters, the calendar, the launch check. | `lib/*.ts` and `lib/*.test.ts` |
| Calendar and reminders | A Google service account writes each task as an all-day event on the calendar of every person it is assigned to, with email reminders 7 days before and on the due date (reminders need domain-wide delegation; see step 9). It runs right after each change in the app, and an Admin can run it again with **Sync calendars now**. | `lib/calendar-sync.ts`, `lib/google/`, `app/calendar/sync/` |
| Automations | **None.** The Airtable base has no automations, and there are no scheduled jobs. Reminder emails come from Google Calendar. | |

Permissions are checked on the server for every page and every save. Hiding a button is never the only protection. The rules are in [CLAUDE.md](CLAUDE.md) (Users and permissions) and `lib/permissions.ts`.

## How we built it with AI

- **Tools:** Claude Code (Anthropic's coding agent) wrote the code, working in this repository with each of us. We did not use other AI coding tools.
- **The agent's rules:** [CLAUDE.md](CLAUDE.md), which the agent reads before every task. In short:
  - **Ask questions first, then propose a plan, and wait for approval before writing code.**
  - **Do not invent business rules.** Unclear rules go to [docs/open-questions.md](docs/open-questions.md). A temporary guess is marked `// ASSUMPTION:` in the code.
  - **Every decision goes in the Decision status table** with its date and who decided, in the same pull request.
  - **Secrets stay on the server.** The Airtable token and Google keys live only in `.env.local` and Netlify. `.env.example` lists names only, and the agent never asks anyone to paste a secret.
  - **No schema changes by the agent.** It never creates, renames or deletes Airtable tables or fields; it proposes the change, and Cecilia makes it. It works only on the team's development copy of the base.
  - **Check permissions on the server**, and use fictional names only in data and tests.
  - **Keep it simple for a non-developer to maintain:** few dependencies, plain code, NMU's look, no features nobody asked for.
- **How a change got in:**
  1. A branch and a pull request, never a push to `main`.
  2. Automated tests (`npm test`) and a Netlify deploy preview to click through.
  3. A teammate reviewed the preview and Cecilia merged.
  4. Netlify deployed `main` automatically.
- **What people decided:** the business rules (who may edit what, how due dates work, what the pages show) came from NMU's feedback (Nov 6 demo, Nov 20 dry run) and the team. The agent built and tested them.

## Deploy from nothing

For NMU, on NMU's own accounts. It takes about an hour. You need a computer with a web browser; you do not need to install anything or write code. Write each secret straight into the place it belongs (Netlify or a password manager) and never send it by email or chat.

Yurun Wang followed these steps from nothing on Dec 7, 2026, on a separate test repository and Netlify site; the notes below come from that test.

1. **Create the accounts** if NMU does not have them yet. The [sponsor handoff](docs/sponsor-handoff.md) says who should own each one:
   - GitHub
   - Netlify
   - Airtable
   - Google Cloud, with the NMU Google account
2. **Copy the Airtable base.** Open the share link https://airtable.com/appWfaCUMdYtUzE9M/shr4b4TBmnPBRkiBl, choose **Copy base** and put it in NMU's workspace. It contains the NonYMCA and YMCA templates, the steps, the job titles and one placeholder Admin. Open the copy and note its **base ID**: the part of the address that starts with `app`.
   - The app finds tables and fields by ID (`lib/airtable/ids.ts`). Copying a base keeps those IDs (checked Dec 4, 2026), so no code changes are needed.

   <img src="docs/images/step2-copy-base.png" width="726" alt="The shared NMU Onboarding (clean) base in Airtable, with the Copy base button at the top">
3. **Put the first Admin in the Users table.** In the copied base, open **Users**. On the placeholder Admin row, type the Program Manager's real name and Google email, with Status **Active** and Rights **Admin**. Everyone else can be added later in the app (Admin → Users).
4. **Create an Airtable token.**
   1. Go to airtable.com/create/tokens → **Create token**.
   2. Name it `NMU Onboarding app`.
   3. Scopes: `data.records:read` and `data.records:write`.
   4. Access: only the copied base.
   5. Copy the token once, straight into step 7.

   <img src="docs/images/step4-create-token.png" width="754" alt="Airtable's Create personal access token form filled in: name NMU Onboarding app, one base under Access, scopes data.records:read and data.records:write">
5. **Copy the code to NMU's GitHub.**
   - **If the team transferred the repository to NMU:** accept the transfer.
   - **Otherwise:** create a new private repository and import this one, with **Import repository** on GitHub.
6. **Set up Google sign-in** in NMU's Google Cloud project: follow [Google sign-in setup](docs/google-sign-in-setup.md), steps 1–3. Use `https://<your Netlify address>/api/auth/callback/google` as the redirect address. You get a Client ID and a Client secret.
   - You only learn the Netlify address once the Netlify project exists. If you do not have it yet, do step 7.1 first, note the address (see 7.1), then come back here.
7. **Create the Netlify site.**
   1. Netlify → **Projects → Add new project**. Under **Import a Git repository**, choose **GitHub**, then pick the repository.
      - The first time, GitHub asks you to **authorize Netlify**. Allow it, and give it access to this repository (choosing **Only select repositories** and picking it is enough).
      - Netlify gives the project an address such as `https://something.netlify.app`. You can find it on the project's overview page and in its deploy settings. This is the address for `NEXTAUTH_URL` and for the Google redirect address in step 6.

      <img src="docs/images/netlify-1-projects.png" width="720" alt="Netlify Projects page with the Add new project button">


      <img src="docs/images/netlify-2-import-git.png" width="720" alt="Netlify's Import a Git repository section with the GitHub button">

   2. Netlify recognizes Next.js. Leave the build command as `npm run build` and the publish directory as `.next` (you can check later under **Project configuration → Developer settings → Build settings**).

      <img src="docs/images/netlify-3-build-settings.png" width="720" alt="Netlify Build settings: runtime Next.js, build command npm run build, publish directory .next">

   3. Before the first deploy, open the environment variables and choose **Add a variable → Add a single variable** for each variable below. Depending on Netlify's menu version, they are under **Project configuration → Environment variables** or **Manage → Keys and secrets**. Choose **Different value for each deploy context** and fill in **Production** only. Leave Deploy Previews and the other boxes empty, even though Netlify suggests filling them: sign-in works only on the main address, so previews show just the login page anyway. Tick **Contains secret values** for the secret ones.

      <img src="docs/images/netlify-5-add-menu.png" width="720" alt="The Add a variable menu with Add a single variable">


      <img src="docs/images/netlify-6-new-variable.png" width="720" alt="The New environment variable form with Key, Contains secret values, Scopes and Values">


      <img src="docs/images/netlify-7-production-value.png" width="720" alt="Different value for each deploy context selected, showing the Production box">

   4. Then **Deploy**.

   | Variable | Value | Required |
   |---|---|---|
   | `AIRTABLE_API_KEY` | The token from step 4 | Yes |
   | `AIRTABLE_BASE_ID` | The base ID from step 2 | Yes |
   | `GOOGLE_CLIENT_ID` | From step 6 | Yes |
   | `GOOGLE_CLIENT_SECRET` | From step 6 | Yes |
   | `NEXTAUTH_SECRET` | A long random value. On a Mac, open Terminal and run `openssl rand -base64 32` | Yes |
   | `NEXTAUTH_URL` | The site's address, for example `https://nmu-onboarding.netlify.app` (no `/` at the end) | Yes |
   | `GOOGLE_SERVICE_ACCOUNT_JSON` | The calendar key, from step 9 | For calendar sync |
   | `GOOGLE_CALENDAR_DELEGATION` | `true` once NMU's Workspace admin has given the calendar key domain-wide delegation | For calendar sync |
   | `APP_URL` | The site's address, for links in calendar events | Optional |

   When you are done, the list looks like this (values stay hidden):

      <img src="docs/images/netlify-4-env-list.png" width="720" alt="Netlify's environment variables list with the Airtable, Google and NextAuth variable names">

8. **Sign in.** Open the site and choose **Sign in with Google** with the email from step 3. You should land on My work, with the Admin menu at the top. Add your colleagues in **Admin → Users**.
9. **Optional: turn on calendar sync and reminder emails.**
   1. Follow [Google Calendar setup](docs/google-calendar-setup.md).
   2. Add `GOOGLE_SERVICE_ACCOUNT_JSON` (and `GOOGLE_CALENDAR_DELEGATION`) in Netlify.
   3. Redeploy: **Deploys → Trigger deploy → Deploy project** (in some menu versions **Activity → Deploys → Trigger deploy → Deploy project**).
   4. Open **Admin → Calendar sync** and choose **Sync calendars now**.
   - **Reminder emails need domain-wide delegation.** Google keeps reminders per person: reminders the app sets belong to whoever the app signs in as. With delegation (`GOOGLE_CALENDAR_DELEGATION=true`) the app acts as each person, so the two reminders are theirs and Google emails them. With calendar sharing (the testing setup), the events appear but show no notification; each person can add their own, or set a default under Google Calendar → Settings → their calendar → **All-day event notifications**. The Dec 7 test confirmed that shared calendars get no notification; the default-notification workaround has not been tested.

If Netlify says **Build failed: unrecognized Git contributor**, the newest commit was made by someone who is not linked to your Netlify team (the free plan builds a private repository for one Git contributor only). Link your GitHub account under Netlify → Team settings → Members → Git contributors, then make one small commit yourself (for example, edit this README on GitHub) so the newest commit is yours. (This did not happen in the Dec 7 test, so these recovery steps are untested.)

If something fails, the [troubleshooting table in Google sign-in setup](docs/google-sign-in-setup.md#7-if-sign-in-does-not-work) covers the usual sign-in errors. A page that says it cannot load data usually means a wrong `AIRTABLE_API_KEY` or `AIRTABLE_BASE_ID`.

**After it is live:**
- Every change to `main` deploys automatically.
- On Netlify's free plan:
  - Each production deploy uses 15 of the 300 monthly credits.
  - A private repository is built only for one linked Git contributor.
  - See the sponsor handoff for details.

## Run locally

For a developer. Needs Node.js 20 or newer.

1. Copy `.env.example` to `.env.local` and fill in the values. Use a development Airtable base and a development Google sign-in client, never NMU's live base. Never commit `.env.local`.
2. Install and start:

   ```bash
   npm install
   npm run dev
   ```

3. Open http://localhost:3000 and sign in with a Google account whose email is on an Active row of the Users table.

Sign-in works only on the address in `NEXTAUTH_URL`, so Netlify deploy previews show the login page only. Test changes locally before merging.

## Tests

```bash
npm test        # the business rules, with made-up data; no Airtable calls
npm run build   # the production build, as Netlify runs it
```

## Where things are

| Page | Who | Folder |
|---|---|---|
| My work (home) | Everyone | `app/my-work` |
| Projects, a project, Create a project | Everyone sees; Admins change | `app/projects` |
| A task | Everyone sees; people assigned, their managing leader and Admins change | `app/tasks/[id]` |
| Calendar | Everyone | `app/calendar` |
| My team | Leadership | `app/team` |
| Users, Task templates, Calendar sync | Admins | `app/users`, `app/templates`, `app/calendar/sync` |
| Sign in | Everyone | `app/login` |

Day-to-day use (creating projects, editing templates, filters) is described in the [template and task guide](docs/template-and-task-guide.md).
