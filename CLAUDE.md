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
| Login | Decided (Dec 4, Team 5; built by Yurun Nov 11, merged with the current app by Carmen Dec 4) | Google sign-in with next-auth 4.24.15 (pinned). A person can enter only if their Google-verified email matches exactly one Users row that is Active and has a valid Access (Users → `Rights`). No email-domain restriction for now. The "Viewing as" menu and `ALLOW_ADMIN_ON_LIVE` are removed; Admin changes work wherever someone is signed in, with the usual permission checks. See Sign-in below and `docs/google-sign-in-setup.md`. |
| Reminder emails | Proposed (Nov 19, Team 5) | Google Calendar sends them: each task event written by the Google Calendar sync (below) has email reminders 7 days before and on the due date, so no extra email service is needed. People whose calendar is not connected get no reminders. Other options considered: NMU's Gmail, Airtable Automations or an email service; NMU wants fewer third-party tools, so do not add a service without team approval. |
| Google Calendar sync | Decided (NMU confirmed after the Nov 20 dry run: "if that is an option, it is better to sync"; built Nov 19, Bonnie) | Every task with a due date is an all-day event on the Google Calendar of each active person it is assigned to (same rule as My work). The app writes the events itself through a Google service account (`GOOGLE_SERVICE_ACCOUNT_JSON`) and keeps them up to date after every change in the app (date, Day 1, name, owner, done ✓, deleted). Each open task's event has two Google Calendar email reminders: 9 AM seven days before the due date and 12 AM on the due date (Nov 19, Team 5); done tasks have none. Admin → Calendar sync (`/calendar/sync`) is one status line, the people table and **Sync calendars now**; the setup steps live only in the setup doc (Nov 29, Bonnie). For testing, each person shares their calendar with the service account; for NMU, domain-wide delegation in their Google Workspace (`GOOGLE_CALENDAR_DELEGATION=true`) needs no sharing. No new Airtable fields. When sync is set up, the task page shows who has the task on their calendar instead of the manual Add to Google Calendar button. Setup: `docs/google-calendar-setup.md`. Connecting your own calendar after sign-in: plan only (Proposed, Nov 29, Bonnie), in the same doc. |
| Calendar page | Decided (Nov 24, team plan for Nov 23–29; built Bonnie) | `/calendar` is a month calendar everyone can open (top menu **Calendar**). Each task with a due date sits on that day in the status badge colors (red overdue, sky blue due in 7 days, grey upcoming, green done with ✓); selecting it opens the task page. **My tasks** uses the My work rule (Task assignment); **Everyone** shows every task in active projects, which everyone may already see read-only, so it gives no new access. A day shows 4 tasks, then "+N more". Tasks without a due date are not shown; the page says how many. On phones the month becomes a list of the days that have tasks. The month is in the link (`?month=2026-11&who=everyone`). No new Airtable fields. Rules: `lib/month-calendar.ts` (+ tests). Nov 30 (Cecilia Ye): each task shows its project (venue) under its name; a **Project** menu shows one project (kept in the link, `&project=rec…`); each active project's Day 1 is a navy box with a small swim ring on that day, linking to the project (not a task, so it does not count toward the 4 per day); a **Busy week** line runs across any week that has not ended and has at least 10 open tasks due (`BUSY_WEEK_OPEN_TASKS`, our assumption, see `docs/open-questions.md`), saying how many tasks, across how many projects, and whose Day 1 falls in it. |
| Role → user type mapping | Decided (confirmed by NMU, Nov 6 demo) | Admin: Program Manager, Program Assistant. Staff: Grant Writer, Board Member. Leadership: Executive Director, Operations Director, Marketing Director. An Admin can change a person's user type in Users → `Rights` later (for example, give a Grant Writer Admin access). |
| Project visibility and editing | Decided (NMU, Nov 6 demo; Leadership rule Nov 7, Team 5) | Everyone can see every project and every task, read-only. People can edit only their own tasks (tasks assigned to them; see Task assignment). Leadership can also edit the tasks of the Staff they manage (Users → `Managed By`). Admins can edit everything. See Users and permissions. |
| Templates | Decided (NMU, Nov 6 demo) | NMU needs at least three reusable templates: **YMCA**, **Swim Safely Series** and **LTS**. Admins must be able to add and remove steps themselves; the current 141 NonYMCA steps will change. See MVP scope. |
| Task attachments | Decided and built (Nov 2026, Yurun) | The task page lets people upload and download files (Work → `Attachments`). Files go to Airtable through its upload API, called only on the server. Each file can be at most 5 MB (the app uses 5,000,000 bytes); for larger files the app asks people to put a Google Drive link in the Link field. Any file type, no limit on the number of files. Uploading and removing files follows the same rule as editing the link (people the task is assigned to, their managing Leadership, Admins). Everyone who can see the task can download its files; Airtable download links expire after about 2 hours. Each upload and removal is added to the task's Notes. |
| Admin changes on the live site during the sponsor test | Replaced by Google sign-in (Dec 4); was Decided Nov 12, Team 5 | From Nov 12 to Dec 4, while sign-in did not exist, the Netlify variable `ALLOW_ADMIN_ON_LIVE=true` turned on Admin changes on the live site for Catalina and her assistant (anyone with the link could make them). Since Dec 4 the app no longer reads it: Admin changes work wherever someone signs in, with the usual permission checks. Delete the variable from Netlify. |
| Page speed: keeping reference tables | Decided (Nov 17, Cecilia Ye) | Pages keep Users, Roles, Template List, Steps, Site and Region for up to 5 minutes instead of reading them from Airtable on every page (`listPageRecords` in `lib/airtable/client.ts`). Any write to one of those tables through the app clears them at once. Work and Session are always read fresh, and writes and permission checks always read Airtable directly. NMU changes these tables only through the app; a change typed straight into Airtable can take up to 5 minutes to show. Dec 3 (Cecilia Ye, before the final presentation, because pages had become slow with 514 tasks): pages also keep the tasks (Work) for up to 30 seconds and read only the Work fields the app uses (`FIELDS.work`); every write through the app, including file uploads, clears them at once, and a change typed straight into Airtable can take up to 30 seconds to show. Saves that compare tasks (Save as template, Add template steps) read fresh data (`loadAppDataFresh`); permission checks and writes always read Airtable directly. Reads no longer wait 220 ms after every page of 100 records; requests just start at least 210 ms apart. Projects (Session) are still read fresh. |
| Project page and long lists | Decided (Nov 17, Cecilia Ye, from tester feedback) | Project page: Admins edit location and Day 1 in one **Project details** form (one Save; location first, then Day 1, each with its own checks). Add a task / Add template steps are buttons above the task list that open one form at a time; Save as template and Delete project sit under **Other actions** at the bottom. Task lists: every group can be shown or hidden; by default only Due in the next 7 days is open; Overdue shows its count and opens with Show (Nov 19, Cecilia Ye; until then Overdue was open too); all groups open once a date filter is picked, and each group shows its first 10 tasks with Show all. Projects page: Day 1 shows how many days away it is, and a project with overdue tasks has a thin red line. Nov 19 (Cecilia Ye): the Projects table has five columns (Project as venue with City, State and template underneath; Day 1; Progress, with unassigned tasks only when there are any; Needs attention, overdue linking to the project with its Overdue filter on, plus due in 7 days; Next due); the per-project overdue lists under the table were removed because that link shows them. Nov 19 (Cecilia Ye, tester feedback): "saved" and "deleted" confirmations pop up bottom-right and close after 6 seconds instead of sitting at the top of the page (previews and warnings stay in the page), and Create project says it is working while the tasks are written. |
| Timeline rules | Proposed | Due date = Day 1 − the step's **Days** value (see Timeline rules below). Edge cases are open. |
| Template management | Decided (Nov 6, Carmen) | Admins can create templates and add, edit, remove and reorder steps. Existing projects retain their tasks. Template renames update the displayed template name on old projects. Saving needs a signed-in Admin. |
| Custom projects and templates from projects | Decided and built (Nov 6, Carmen) | Create Project: Profile can be "No profile" (empty project, tasks added by hand), and "Choose which steps to include" lets Admins untick steps of a profile; Day 1 stays required. Project page: Admin "Save as template" turns the project's tasks into a new Active template (Days = days before Day 1, worked out from each task's due date; tasks without a due date are left out; dependencies are not copied; a task assigned to a person is saved with that person's role(s) from Users → Roles, added to its own Assigned Roles, because a template cannot name people, decided Nov 6, Carmen). Admins can delete a template only if no project uses it and none of its steps is linked to tasks; NonYMCA and YMCA cannot be deleted. All need a signed-in Admin. Project page also has "Add several template steps at once": tick many steps, one shared owner, due dates from Day 1, steps whose name is already a task are skipped, same permission checks as a single task (owner can be changed per task afterwards). Templates page: "Create a new template" can start blank or as a copy of an existing template (steps copied, dependencies between copied steps kept; nothing is saved until Save template). Template steps can be reordered by pressing and holding a step title, then dragging (Up/Down buttons remain). Not yet tried against live Airtable. |
| Template step dragging and Projects rows | Decided (Nov 29, Carmen; work set by Cecilia Ye) | Each template step shows a ⠿ drag handle on hover (always on touch screens); pressing it lets the step be dragged at once, and a navy line shows where it will drop (holding the title still works; Up/Down stay for keyboards). Projects page: with no active projects it shows one sentence and, for Admins, **+ Create a project**; clicking anywhere on a project's row opens it (the venue link is stretched over the row with CSS, so keyboard users still Tab to a real link; the overdue and Drive links in the row keep working). |
| Duplicate projects | Decided (Nov 6, Carmen) | Same Site + Template + Day 1 keeps the existing project and all tasks unchanged. Offer View project details or Skip; additional tasks are added explicitly, never by applying new template steps automatically. |
| Project location and deletion | Decided and built (Nov 6, Carmen) | A project's location is typed in on Create a project as City, State (2-letter code) and Venue (stored as the Site's Program Name), with suggestions from the existing Site records. If the typed location matches a Site (ignoring case, spaces and punctuation) it is reused; otherwise a Site, and a Region such as `Seattle WA` if needed, are created. A similar name in the same city (a possible typo) asks "Did you mean…?" first. Admins can change a project's location with Edit location. Admins can permanently delete a project and all of its tasks from the app after typing the word **delete** to confirm (was the full project name until Nov 19, changed by Cecilia Ye from tester feedback); deleting a project keeps its Site. Both need a signed-in Admin. No new Airtable fields were needed: the app writes new records into Site and Region. Unused sites can be deleted from the existing-sites list by right-clicking a site (confirmation shown; refused if any project or instructor still uses it; Region kept; Admin only). |
| Navigation | Decided (Nov 19, Cecilia Ye) | Top menu: My work · Projects · Calendar · (Leadership) My team · (Admin) Admin ▾ (Calendar added Nov 24, Bonnie). **+ Create a project** is a button on the Projects page instead of a top-menu item. The Admin menu lists Users, Task templates and Calendar sync, each with a one-line note (Who manages whom moved into Users on Nov 22). The Data check page was removed (it was a development check and showed everyone's email). The Projects page's all-tasks section is called "All tasks — everyone, every project". Calendar sync moved to `/calendar/sync` on Nov 24 (Bonnie) so that `/calendar` is the month calendar for everyone; it stays in the Admin menu. |
| NMU dry-run feedback, quick fixes | Decided (Nov 22, Cecilia Ye) | Create project calls the profile **Task template** ("No template" for an empty project) with a one-line explanation and a link to the templates page. When a typed venue looks like an existing site (for example "Seattle University_Special Project"), the "No, … is a different site" tick appears right away instead of only after a failed submit. Admins can delete a single task from the task page (Delete task… at the bottom, tick to confirm; the template and other tasks are kept). The Task templates page says how to reorder steps. Still open with NMU: whether one site can run several differently named projects (would need a project-label field). |
| Users page for a Program Manager | Decided (Nov 22, Cecilia Ye) | The Users page uses PM words: **Access** for user type (each option says what it allows), **Job title** for role, and "All Staff" etc. where a task is assigned to a user type. Admins set a Staff member's **Reports to** (Users > Managed By) in that person's row; the table shows Reports to for Staff and "Manages: …" for Leadership. The separate Who manages whom grid is gone for Admins (/team sends them to Users); Leadership keep **My team**. Job titles (the Roles list) are folded under the users table. Stored field values and permission rules are unchanged. |
| UI consistency pass | Decided (Nov 22, Cecilia Ye) | One look on every page, checked against the Impeccable design guidelines (impeccable.style, used as a reference only; nothing added to the repo). `app/globals.css` has one type scale (`--text-xs` … `--text-xl`) and one input style; buttons are **primary** (one main action), **secondary** (everything else, also the default for a plain `<button>`), **danger** (red outline, for anything that deletes for good) and **small** (inside tables, lists and section headings). Page titles stay uppercase; a title that is a name (a task or a project) is not (`h2.title-name`). Task and project pages show breadcrumbs (Projects › project). Every page sets its browser-tab title. Submit buttons say "Saving…" and cannot be clicked twice (`app/_components/submit-button.tsx`). On screen the words are Task template, Job title and Access (no "profile", "role" or "user type"). No inline styles except computed positions and widths. |
| Task page layout | Decided (Nov 22, Cecilia Ye, PM feedback) | Mark as done / Reopen sits next to the task title. For Admins the facts table is the edit form: task name, due date and task type are inputs, **Change…** opens the people picker for Assigned to, and one **Save changes** saves them (same server checks as before; replaces the folded Edit task details box). **Delete task…** is at the bottom of the page. Empty states (no link, files or notes) use the same small grey text. Everyone else sees the read-only table. |
| Task page and page states | Decided (Nov 30, work set by Cecilia Ye; built Yurun) | While a page reads Airtable, grey placeholder rows show (`app/loading.tsx`). An unexpected error shows an NMU-style page with **Try again** and **Back to My work** (`app/error.tsx`); a wrong address, or a task or project that no longer exists, shows **Page not found** (`app/not-found.tsx`). When Airtable cannot be read, pages say so in one plain sentence with **Try again**; the technical message goes only to the server log (`app/_components/load-error.tsx`). Removing an attachment asks in the page (Yes, remove / Cancel) instead of a browser pop-up. The task page's due date and the filters' From/To are picked from a calendar (`<input type="date">`); the server still accepts `YYYY-MM-DD` and `MM/DD/YYYY`. The step reference at the bottom of the task page is shown to Admins only, folded under **Step reference**. |
| My work home page | Decided (Nov 30, work set by Cecilia Ye; built Yurun) | My work stays the home page (`/` goes to `/my-work`). It opens with "Good morning/afternoon/evening, <first name>." (Pacific time) and today's date written out. The four numbers are links that open their task group (`/my-work?open=overdue|due-soon|open|done`; Open in total opens every open group); a 0 is plain text. Nov 30 (Cecilia Ye): the top is one welcome area: date, greeting, one sentence on what is overdue or due in 7 days (`workSummary`), the four numbers, and on the right **Next launch**: the venue, "Starts in N days" (today/tomorrow), city and Day 1, and progress (links to the project) and **See all projects**. The launches table that used to sit under it was removed (it repeated the Projects page). After Mark as done, the pop-up has **Undo** for 10 seconds, which runs the existing Reopen (same permission check; Notes record both). Rules: `lib/my-work-home.ts` (+ tests). No new Airtable fields. |
| Small animations and simpler task screens | Decided (Nov 30, Cecilia Ye) | Animations take 150–250 ms, only show that something changed and never run on page load; reduced motion turns them off: a task group or a template step slides open when someone opens it; Show/Hide buttons carry a turning chevron; a moved template step flashes light blue once; buttons press down slightly; the Admin menu fades in; progress bars slide when progress changes (styles in Cecilia's section of `app/globals.css`). The Mark as done badge has no animation: the page reloads after saving, so there is nothing to animate from. Projects are named by their venue everywhere tasks are listed (task tables, breadcrumbs, the project page title with city and Day 1 under it, Next launches, the calendar), like the Projects page; the stored Session name shows on hover (`lib/project-label.ts`). Task filters (Nov 30, Cecilia Ye: the boxed panel of uppercase pills looked generated): one quiet toolbar with a line under it, no box; Due is a segmented control in sentence case with a small red count on Overdue; Program, State, City and Task type stay always visible as compact selects beside it (their labels are for screen readers only); Clear filters is a text button, greyed out while nothing is filtered; "Showing N of M tasks" appears only when a filter is on. My work has no intro line under the greeting (removed Nov 30, Cecilia Ye). Project page: the venue is the title with "City, ST · Day 1" under it; the facts table keeps Template, Status and Progress; Admins open the Project details form with **Edit project details** instead of seeing it open above the task list. Task page: the calendar line is short ("On Google Calendar for … · updates automatically"). The calendar's month title is uppercase like other page titles. Summary boxes keep their coloured top edge (sky blue; red when overdue, navy open, green done), as Cecilia Ye preferred over colour on the number alone. Form fields: every text field, date, select and text box is 14 px regular Lato (fields used to take their label's size and weight, so they differed by page), and every label that holds one is 13 px bold. |
| Launch check | Decided (Nov 30, Cecilia Ye) | While an Admin picks Day 1 on **Create a project** (with a task template) or changes it in **Edit project details**, a **Launch check** under Day 1 shows, before saving, how the project's open tasks would land on top of the other active projects' open tasks (from this week on): the heaviest week's total across all projects (Edit project details adds "down/up from N with the current Day 1"), the three heaviest weeks with the count per project, how many tasks would already be overdue, and **Week by week** (folded table; weeks with `BUSY_WEEK_OPEN_TASKS` or more marked busy, as on the calendar). The heaviest week is the headline because it falls as Day 1 moves away from other launches (one NonYMCA project alone peaks at 22, the steps due 112 days before Day 1); a count of busy weeks barely changed between dates. Dec 3 (Cecilia Ye, TA feedback that it was too much to read): the check now shows one line, "Busiest week: N tasks" (Edit project details adds "· N more/fewer than now"), one grey line with that week and the projects it overlaps with ("Dec 20–26, overlaps with Seattle University and 2 other projects"), and the overdue warning when there is one; the list of the three heaviest weeks and the Week by week table were removed. It updates as Day 1, the template or the chosen steps change. It suggests no dates (timing suggestions are out of scope). Read-only, no new Airtable fields; the server checks on Save are unchanged. Replaces the project Timeline chart tried earlier the same day (removed: it led to no decision). Rules: `lib/launch-check.ts` (+ tests). |
| Notes from other launches | Decided (Nov 30, Cecilia Ye) | The task page shows **Notes from other launches**: what people typed on the same template step (Work → Step) in other projects, up to 3 projects, newest note first, 3 notes each with "N more notes" linking to that task, with the venue, its Day 1 and when it was done. Automatic lines the app writes (marked done, reopened, files, edits, "Task created.") are left out; a note typed when the task was added is kept. Hidden when there is nothing to show and for one-off tasks. Read-only, everyone can already read every task, no new Airtable fields. Rules: `lib/past-notes.ts` (+ tests). |
| Clearer editing | Decided (Nov 30, Cecilia Ye) | Task page (Admins): **Change…** lists job titles (with how many people hold each) and, under each job title, its people, with the current assignment ticked; an Admin can assign a task to job titles, people or both (Work → Assigned Roles and Owner; saving clears Assigned User Type, and the picker says so when the task had one). **Save changes** stays grey until something changes, shows "Unsaved changes", and leaving the page with unsaved changes asks first. Project page: Edit project details puts Day 1 first, then the location; the list of existing sites and the right-click delete hint appear only once the location is changed; **Cancel** closes and resets the form; the project page's filters offer Due and Task type only (Program, State and City have one value inside a project); the delete button says "Delete project and its N tasks". Task templates: the editor opens only after Edit template or Start; the days field is **Days before Day 1** with the date in words under it (`lib/day-offset.ts`); **Save template** sits in a bar that stays at the bottom of the screen and says when there are unsaved changes, and leaving with unsaved changes asks first; Up, Down and Remove show on the step being pointed at or tabbed into (always on touch screens). |
| Adding tasks and read-only tasks | Decided (Dec 1, Cecilia Ye) | **Add a task** and **Add template steps** on a project page assign the new task the same way as the task page's **Change…**: job titles and/or people (Work → Assigned Roles and Owner; shared picker `app/_components/assign-options.tsx`), instead of one person. Picking a template step in Add a task ticks that step's job titles. Add template steps offers "Each step's own job titles, as when a project is created" (Task assignment rule 5; the default; steps without job titles are added with no one assigned, and the form says how many) or "The same job titles or people for all of them". Staff still add tasks only for themselves ("Assigned to you", no picker; the server refuses job titles from Staff, since a job title would put the task on other people's lists). Leadership still cannot add tasks. The task page tells someone who can only read the task: "You can view this task. The people it is assigned to, the leaders who manage them and Admins can change it." Rules: `lib/project-tasks.ts` (+ tests). No new Airtable fields. |
| Task and team permissions | Decided (Nov 6, Carmen; editing scope Nov 7, Team 5) | Admin: all tasks and shared templates. Leadership: on their own tasks and on tasks assigned to Staff in their Managed By list, they can mark done or reopen, add notes and edit links. Reassigning, changing dates, names or types, and creating tasks stay Admin-only. Leaders can add or remove their own Staff members; initialize the current team with all Staff once. Staff: edit own tasks only, read-only access to every other task and project. Project participation alone never grants project-wide management. |
| Projects and Templates polish | Decided (Nov 29, Carmen; work set by Cecilia Ye) | Counts use `plural()` in `lib/plural.ts` ("1 task", "3 tasks"), never "task(s)". Day 1 (Create a project and Project details) and the due date in Add a task are picked from a calendar (`<input type="date">`); the server accepts `YYYY-MM-DD` and `MM/DD/YYYY` and keeps dates date-only. The task page's due date and the filters' From/To were still typed as MM/DD/YYYY until Nov 30, when they moved to the same calendar picker (Task page and page states row). Projects, Create a project and Task templates each open with one sentence. Task templates: **Create a new template** is one dropdown (Blank template, or Copy of a template) and a **Start** button. |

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
| Reassign tasks, change task dates/name/type | Yes | No | No |
| Manage users, roles, profiles and steps | Yes | No | No |
| Deactivate users | Yes | No | No |
| Delete a project and its tasks | Yes | No | No |
| Maintain a Leadership user's Staff list | Every list | No | Own list only |

NMU confirmed the rule on Nov 6: **everyone can see everything, but only edit their own tasks. Admins can edit everything.** "Own tasks" means tasks assigned to the person by any rule under Task assignment. On Nov 7 the team added one exception: Leadership can also edit the tasks of the Staff they manage (Task assignment rule 6). The Program Manager and Program Assistant are Admins. Leadership cannot reassign tasks, change task dates, names or types, or create tasks; those stay Admin-only (Nov 7). Global user-role administration and shared-template editing remain Admin functions. Rows that NMU did not discuss (project creation, user management) are unchanged.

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
6. **Leadership:** Users → `Managed By` records which Leadership user(s) manage a person. A person can have several. Leadership already sees everything (rule above), so `Managed By` does not change what anyone sees. It changes what they can **edit**: a Leadership user can edit a task (mark done or reopen, notes, links) if it is assigned, by any rule above, to at least one active Staff member they manage. Editing here means only: mark done or reopen, add notes, edit links. Reassigning, changing dates, names or types, and creating tasks stay Admin-only. Removing a Staff member from a leader's list removes this; a shared task stays editable if another managed Staff member is still assigned. Decided Nov 7 by Team 5. NMU asked on Nov 6 for views by role (Program Manager, Program Assistant, Executive Director), so pages are still organized by role, not by who manages whom.
7. **Team initialization:** populate the current Staff's existing `Managed By` links with the current Leadership users once. There is no runtime "empty means all" rule and no new Team Configured field. Explicitly clearing a leader's Staff list leaves it empty. Later Staff are added through the list rather than automatically granted to every leader.
8. Team changes, task-detail editing and extra-task creation need a signed-in person with the permission above. The server re-reads active users, team memberships and task assignments on every mutation.

Only NMU staff log in. Host sites, coaches, athletes and families do not get accounts in the MVP.

### Sign-in

- People sign in with Google. Google only proves who they are; the app asks for nothing but their name and email (scopes `openid email profile`).
- The Airtable Users table decides who may come in: the Google-verified email must match exactly one Users row (ignoring case and spaces), Status must be Active, and Access (`Rights`) must be Admin, Staff or Leadership. Nobody is created automatically and nobody gets a default user type.
- The session cookie holds only the email. Every page and every form submission looks the person up in Users again. Form submissions read Users fresh from Airtable, so a deactivated person or a changed Access, Job title or Reports to applies to their very next save. Pages use the Users list kept for up to 5 minutes (Page speed decision); changes made in the app clear it at once.
- Anyone without access lands on the login page, which says why (not on the list, Inactive, the same email twice, no Access) and offers Sign out.
- A session lasts 8 hours from sign-in. After that, the person signs in again.
- Sign-in works only on the address in `NEXTAUTH_URL` (localhost on a laptop, the fixed Netlify production address online). Other addresses, such as Netlify deploy previews, show the login page and cannot be used. There is no fallback user.
- Only the login page, the sign-in endpoints (`/api/auth/…`), the logo, the browser-tab icon and `robots.txt` open without signing in (`middleware.ts`).

## MVP scope

In scope:
- An admin creates a project from a site-type profile and a Day 1 date. Tasks get due dates and assigned roles automatically.
- Moving Day 1 moves every open task's due date with it.
- **My work list:** one person's tasks across all active projects, earliest first.
- **Projects (All projects):** every active launch, with its progress and overdue tasks. Every active user sees every launch, read-only outside what they may edit.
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
  - Fonts: Montserrat for headings, navigation and buttons (uppercase, letter-spaced); Lato for body text. The font files are in `app/fonts` (latin subset from Fontsource, SIL Open Font License) and loaded with `next/font/local`; until Dec 2 they were downloaded with `next/font/google`, which broke the production build of PR #42 twice (Dec 2, Cecilia Ye).
  - Buttons are rounded "pill" buttons, like the NMU site.
  - Use red only for overdue tasks, and green (`#2E7D5B`) only for completed tasks (Nov 17, Cecilia Ye). Due soon stays sky blue; open work stays navy.
  - The one other use of red is the outline of a button that deletes something for good (`button-danger`, Nov 22, Cecilia Ye).
  - Sky blue is never used for text on white (contrast 2.1:1); text and focus rings are navy.
  - The browser-tab icon is a simple swim ring in navy and sky blue (`app/icon.svg`, drawn by the team, not an NMU image; Nov 30, Cecilia Ye). Swap it for NMU's logo if NMU sends one and agrees.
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

**Team page (Nov 6):** a leader's team is shown as a list with "Remove from my team" and "Add staff"; removing someone warns that the leader will no longer be able to edit that person's tasks (nothing is deleted, and everyone can still see every task) and takes effect on Save team.

**Staff teams, Admin view (Nov 6):** /team shows Admins one grid: every Staff member (rows) against every Leader (columns) with checkboxes, saved at once; it edits Users > Managed By, changes only Leadership ids and keeps any other value in the field. Admins see only the grid (no per-leader dropdown). Leadership users see only their own team list on /team. Everyone still sees every project and task elsewhere in the app.

**Filter test data (Nov 6):** `node scripts/seed-filter-test.mjs` shows a plan; add `--yes` to create 9 TEST projects (different states and Day 1 dates, 14 tasks each, some completed); `--cleanup --yes` deletes them. Test sites are all named "TEST ...". Development base only.
