# CLAUDE.md: NMU Onboarding Management System (MVP)

Read this file before every task. It tells you what we are building, which decisions are already made, and how we want you to work. The full requirements are in `docs/build-prompt.md`. Open questions are in `docs/open-questions.md`.

## What we are building

No More Under (NMU) is a Seattle nonprofit that teaches children water safety. Each new Swim Safely site needs about 141 onboarding tasks. Today those tasks live in one Google Sheet, and the reminders live on one Program Manager's calendar. NMU is growing from 6 sites to 13 by the end of 2027.

We are building a web app on top of NMU's Airtable base. An admin picks a site-type profile and enters the program's Day 1 date, and the app creates every task with a due date and an owner. Staff see their own work list, and everyone can see every launch at a glance. NMU staff do not need their own Airtable seats.

The app is built by UW iSchool INFO 492, Team 5 (Bonnie Zhang, Cecilia Ye, Yurun Wang, Carmen Liu), in autumn 2026. NMU will maintain it after handoff, without a developer.

## Decision status

Every decision below is marked **Decided**, **Proposed** (our recommendation, not final) or **Open**. Do not treat a Proposed or Open item as settled. If a task depends on one, stop and ask.

| Area | Status | Decision |
|---|---|---|
| Data | Decided | Airtable is the system of record. The app reads and writes it through the Airtable API. There is no other database. |
| Code repository | Decided | GitHub (this repository, private). |
| Coding agent | Decided | Claude Code or Codex. |
| Hosting | Decided (Oct 26) | Netlify (free plan), deployed automatically from `main`. Use Netlify Functions for server-side code and a Netlify scheduled function for the daily reminder job. Chosen over Vercel because Vercel's free plan is for personal, non-commercial use only. |
| Framework | Proposed | Next.js (App Router) with TypeScript. |
| Login | Proposed | Google sign-in with NMU's Google Workspace accounts. A user can enter only if their email is an active row in the Airtable Users table. |
| Reminder emails | Open | The options are NMU's Gmail, Airtable Automations or an email service. NMU wants fewer third-party tools, so do not add a service without team approval. |
| Role → user type mapping | Decided (confirmed by NMU, Nov 6 demo) | Admin: Program Manager, Program Assistant. Staff: Grant Writer, Board Member. Leadership: Executive Director, Operations Director, Marketing Director. An Admin can change a person's user type in Users → `Rights` later (for example, give a Grant Writer Admin access). |
| Project visibility and editing | Decided (NMU, Nov 6 demo; Leadership rule Nov 7, Team 5) | Everyone can see every project and every task, read-only. People can edit only their own tasks (tasks assigned to them; see Task assignment). Leadership can also edit the tasks of the Staff they manage (Users → `Managed By`). Admins can edit everything. See Users and permissions. |
| Templates | Decided (NMU, Nov 6 demo) | NMU needs at least three reusable templates: **YMCA**, **Swim Safely Series** and **LTS**. Admins must be able to add and remove steps themselves; the current 141 NonYMCA steps will change. See MVP scope. |
| Timeline rules | Proposed | Due date = Day 1 − the step's **Days** value (see Timeline rules below). Edge cases are open. |

When a decision is made, update this table in the same pull request.

## Airtable

- **Base:** the team's copy of the instructor's NMU sample base. Use this **development copy** only. Never connect to NMU's live base.
- **Tables:** Users, Roles, Template List, Steps, Region, Site, Session, Instructors, and Work or Program Tasks.
  - The table holding the 141 imported tasks may be called **Program Tasks** or **Work**, depending on the copy. Confirm with Cecilia which table generated tasks go into before writing to either one.
- **Field names:** inspect the actual field names and links before writing code. Do not guess.
  - Some names are spelled oddly. Use them exactly, for example `Dependancies` in Steps.
  - Record the field mapping in `docs/data-model.md`.
- **Changes:** do not create, delete or rename tables or fields yourself. Propose the change, and Cecilia makes it in Airtable. Cecilia owns the data model.
- **API limits:** about 5 requests per second per base, and at most 10 records per create or update request. Batch the writes when generating a project's tasks.
- **Safe task generation:**
  - Generating tasks must be safe to repeat. Submitting the same project twice must not create duplicate tasks.
  - Creating a new project must never change another project's tasks.
  - Editing a profile changes only projects created afterwards.

## Timeline rules

- Each step has a numeric **Days** value.
  - Due date = Day 1 − Days.
  - A positive value means before Day 1. For example, 120 is about 4 months before.
  - A negative value means after Day 1. For example, −14 is 2 weeks after.
- Treat dates as date-only (`YYYY-MM-DD`), and use Pacific time for "today" and "overdue". Do not pass dates through UTC timestamps; that shifts them by a day.
- If an admin moves Day 1, every **open** task's due date moves with it. Completed tasks keep their dates.
- Open questions: does −1 mean Day 1 or Day 2? Do weekends matter? Ask before you choose. Do not decide these yourself.
- A step that lists more than one role is shared by all of them (Task assignment rule 5). NMU confirmed on Nov 6 that anyone sharing a task may mark it done.

## Secrets and security

- The Airtable token stays on the server.
  - Use it only in route handlers and server actions.
  - Never use it in client components or in any `NEXT_PUBLIC_` variable.
- Secrets live only in `.env.local` (which git ignores) and in Netlify's environment variables.
  - Never commit `.env*` files, tokens or passwords. The one exception is `.env.example`, which lists variable names with empty values.
  - When you need a new variable, add its **name** to `.env.example` and tell us which variable to set.
  - Never ask a team member to paste a secret into the chat.
- Check permissions on the server for every request. Hiding a button is not enough.
- The sample data uses fictional names. Do not add real NMU staff, family or volunteer data to the repo or to test fixtures.

## Users and permissions

There are three user types. Access follows the user type, not the person. Admins change user types in the app, with no developer needed.

| Action | Admin | Staff | Leadership |
|---|---|---|---|
| See own work list | Yes | Yes | Yes |
| See every project and every task (read-only), including the all-projects view and project history | Yes | Yes | Yes |
| Edit a task: mark done or reopen, add notes, edit links | Any task | Own tasks only | Own tasks, and tasks of the Staff they manage |
| Add new tasks | Any project | Only projects they work on | No |
| Create projects from a profile | Yes | No | No |
| Reassign tasks, change dates | Yes | No | No |
| Manage users, roles, profiles and steps | Yes | No | No |
| Deactivate users | Yes | No | No |

NMU confirmed the rule on Nov 6: **everyone can see everything, but only edit their own tasks. Admins can edit everything.** "Own tasks" means tasks assigned to the person by any rule under Task assignment. On Nov 7 the team added one exception: Leadership can also edit the tasks of the Staff they manage (Task assignment rule 6). The Program Manager and Program Assistant are Admins. Rows that NMU did not discuss (adding new tasks, project creation, user management) are unchanged.

Two terms that are easy to confuse:
- **Role** (from the Roles table, e.g. Program Manager, Program Assistant) is one way to say **who a task is assigned to** (see Task assignment below).
- **User type** (Admin, Staff, Leadership) decides **what a person can see and do in the app**. A task can also be assigned to a user type.

### Task assignment

1. A task can be assigned to any mix of:
   - one or more people (Work → `Owner`)
   - one or more roles (Work → `Assigned Roles`)
   - one or more user types (Work → `Assigned User Type`)
2. A task appears on a user's **My work list** if any of these is true:
   - they are an Owner
   - they hold one of the Assigned Roles
   - their user type (Users → `Rights`) is one of the Assigned User Types
3. Everyone can view every task. Everyone the task is assigned to can update it (mark done or reopen, notes, links). Each task is one Work record, so they all see the same status after a page refresh. NMU confirmed on Nov 6 that when two people share a task, either may mark it done, and either may reopen it if it was marked by mistake.
4. **Admins** can view and edit any task and reassign it. A task appears on an Admin's own My work list only when it is assigned to them by one of the rules above.
5. **Generating tasks:** each new task gets all of its Step's roles in `Assigned Roles`. `Owner` stays empty.
6. **Leadership:** Users → `Managed By` records which Leadership user(s) manage a person. A person can have several. Leadership already sees everything (rule above), so `Managed By` does not change what anyone sees. It changes what they can **edit**: a Leadership user can edit a task (mark done or reopen, notes, links) if it is assigned, by any rule above, to at least one active Staff member they manage. Decided Nov 7 by Team 5. NMU asked on Nov 6 for views by role (Program Manager, Program Assistant, Executive Director), so pages are still organized by role, not by who manages whom.

Only NMU staff log in. Host sites, coaches, athletes and families do not get accounts in the MVP.

## MVP scope

In scope:
- An admin creates a project from a site-type profile and a Day 1 date. Tasks get due dates and assigned roles automatically.
- Moving Day 1 moves every open task's due date with it.
- **My work list:** one person's tasks across all active projects, earliest first.
- **All projects:** every active launch, with its progress and overdue tasks. Every user can see it (read-only).
- **Task page:** status, notes, Google Drive links and history.
- Email reminders to the task owner one week before and on the due date.
- Admin tools: edit site-type profiles, steps and users in the app.
- At least 2–3 working site-type profiles (an NMU success metric). NMU needs **YMCA**, **Swim Safely Series** and **LTS** (Nov 6). The base has `NonYMCA` (141 steps) and an empty `YMCA` today.
  - Templates are reused for every new site of that type.
  - Admins add, remove and edit steps in the app, without a developer. NMU will maintain the step lists themselves, so we do not need to finalize each template's steps (for example, which steps YMCA sites skip) before handoff.

Should have: task dependencies ("waiting on"), shown on the task for display only. They do not block other tasks.

Out of scope for now: partner or family logins, family registration, text messages, a mobile app, budget tracking, creating Drive folders automatically, and timing suggestions based on past projects.

## How to work with us

1. **Ask questions first.** Before you start, tell us what is unclear or contradictory in this file or in the task.
2. **Propose a plan before writing code.** Wait for approval, then check the plan against the in-scope list.
3. **Build in stages and test each stage before moving on.** At the end of each stage, tell us how to check it. The order is:
   1. Connect Airtable.
   2. Generate tasks from a profile and a date.
   3. Build the two views.
   4. Add logins and permissions.
   5. Test, then add the remaining features.
   
   The detailed checks are in `docs/build-prompt.md`.
4. **Do not add features we did not ask for.** If something seems missing, ask.
5. **Do not choose business rules on your own.** If a rule is not written here, add it to `docs/open-questions.md` and ask. If you must use a temporary assumption, mark it in the code with `// ASSUMPTION:`.
6. **Keep it simple.** NMU will maintain this without a developer. Prefer fewer dependencies, and plain, readable code over clever code.

## Design

- Match NMU's own website (nomoreunder.org) so the app feels familiar to staff. Decided Nov 4 by Team 5, on the instructor's suggestion.
  - Colors: navy `#2C3185` for headings, links and primary buttons; sky blue `#3EBFEF` for accents (header line, progress, hover); text `#181D26`; light blue-gray backgrounds. The tokens are in `app/globals.css`.
  - Fonts: Montserrat for headings, navigation and buttons (uppercase, letter-spaced); Lato for body text. Both are loaded with `next/font/google`.
  - Buttons are rounded "pill" buttons, like the NMU site.
  - Use red only for overdue tasks.
  - The header shows NMU's logo (`public/nmu-logo.png`, taken from nomoreunder.org on Nov 4). Confirm with NMU that we may use it, and ask for a high-resolution or SVG version. Do not add other NMU images without asking.
- Keep the look plain and clean, like an admin tool. Use tables and lists. Avoid heavy card grids, gradients and decorative icons.
- Build for laptop browsers first. The app only needs to be usable on a phone.

## Repository conventions

- Work on a branch and open a pull request into `main`. Do not push straight to `main`.
- Only one person (or agent) works on a given feature at a time, to avoid conflicts.
- Record decisions in the Decision status table above, with the date and who decided.
- Keep `README.md` short: how to run the app locally, which environment variables it needs (names only) and how to deploy.
- When a change affects the docs NMU will receive (user guide, admin runbook), update them too.

## Key dates

- Week 5: set up the Airtable data and confirm the profiles.
- Weeks 6–7: core build (logins, project creation, timeline rules, both views).
- Week 8: test with NMU. The dry run is on November 20.
- Week 9: polish and write the docs. The final presentation is on December 4.
- Week 10: hand off to NMU (the app, user guide, admin runbook and grant application).
