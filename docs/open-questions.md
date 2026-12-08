# Open Questions (Parking Lot)

Open questions and working assumptions. Update this file whenever NMU answers something.

Each item has a status:
- **Open:** waiting for NMU
- **Assumed:** we picked an answer for now; NMU should check it
- **Decided:** settled

## Questions for NMU

| # | Question | Status | What we assume for now |
|---|---|---|---|
| 1 | YMCA profile: should Steps 40, 43, 44, 74, 85 and 116 be removed? These are registration steps the Y handles. | Decided (Nov 6) | NMU did not choose steps. Admins will build and edit the YMCA template's steps in the app themselves; the current task list will change. |
| 2 | At YMCA sites, does NMU still contact families? This affects Steps 77, 78, 79, 83, 84, 91, 95, 98, 100, 103, 111, 121 and 130. | Open | Kept |
| 3 | Step 75: how is the family or athlete list handled at YMCA sites? | Open | Kept as is |
| 4 | Does Days = −1 mean Day 1 of the program or Day 2? | Assumed | Due date = start date − Days, so −1 is the day after the start date, which is program day 2. The original Program Raw Data (Nov 6) agrees: "Program day 1" = 0 and "Program day 2" = −1. NMU should still confirm. |
| 5 | Who owns a step that lists more than one role? | Decided (Nov 6) | All listed roles share the task (Task assignment rule 5). NMU confirmed either person may mark a shared task done, and either may reopen it. |
| 6 | Which steps must finish before others can start (dependencies)? | Open | Display only. The MVP doesn't block anything. |
| 7 | Should partner-site staff ever log in? | Open | No. Only NMU staff log in. |
| 8 | Which staff person covers which role? | Open | An admin assigns roles in the Users table |
| 9 | Should email reminders come from an NMU Google account? Who should get copied? | Open (partly answered Nov 6) | NMU said Google email works for reminders and sign-in. Who gets copied is still open. Remind the task owner 7 days before and on the due date. |
| 10 | If a start date changes, should completed tasks keep their old dates? | Assumed | Only open tasks move |
| 11 | When is a project "done"? | Assumed | When an admin marks the Session Complete |
| 12 | Which templates does NMU need? | Decided (Nov 6) | At least YMCA, Swim Safely Series and LTS, each reusable. Admins add and remove steps themselves. |
| 13 | Who can see and edit what? | Decided (Nov 6) | Everyone sees every project and task (read-only). People edit only their own tasks. Admins edit everything. See CLAUDE.md > Users and permissions. |
| 14 | Can Leadership edit the tasks of the staff they manage (Users → Managed By)? | Decided (Nov 7, Team 5) | Yes. A Leadership user can edit a task assigned to at least one active Staff member they manage. Views stay organized by role, as NMU asked. NMU should confirm at the next check-in. |
| 15 | Do notes and links count as "editing"? | Assumed | Yes. Only people the task is assigned to, their managing Leadership, and Admins can add notes or change the link. Everyone else can read them. |
| 16 | When Day 1 moves, what happens to an open task whose due date an Admin changed by hand? | Assumed (Nov 10, Cecilia Ye) | It moves by the same number of days as Day 1 and keeps its hand-made adjustment, instead of going back to Day 1 − Days. Marked `// ASSUMPTION:` in lib/day-one.ts. The team should confirm. |
| 17 | Quick due-date filters: what do Today / This week / This month cover, and where do overdue tasks go? | Assumed (Nov 11, Cecilia Ye) | They start **today**: This week = today to Sunday; This month = today to the last day of the month. Overdue open tasks have their own **Overdue (N)** button, with the count in red. A typed Custom range stays exact. Marked `// ASSUMPTION:` in lib/task-filters.ts. Confirm with NMU. |

## Assumptions we made ourselves

- One project = one Session in Airtable, at one site, using one profile.
- Changing a profile affects only new projects. Existing projects keep their tasks.
- User types come from the **Rights** field in the Users table: Staff, Leadership or Admin.
- Dates are date-only. Pacific time is used for "today" and "overdue".
- A project lasts 5 days (Duration (Days) = 5). The original data's "post" offsets assume this, for example 3 days post = −8. Tasks keep their fixed Days even if a program is shorter or longer.
- **Views (Nov 1, Zhang Yongyi):**
  - "Due soon" means due today or within the next 7 days, to match the planned 7-day reminder.
  - ~~Staff don't see All projects yet.~~ Replaced Nov 6: NMU decided everyone sees every project (question 13).
  - Mark done / reopen and editing the link: anyone the task is assigned to (see Task assignment in CLAUDE.md), or an Admin. *(Updated Nov 3.)*
  - ~~Adding notes and opening a task page: Admin and Leadership on any task; Staff only in projects they work on.~~ Replaced Nov 6: everyone can open every task page; only people assigned to the task (and Admins) can add notes (questions 13 and 15).
  - "Reopen" clears Completed Date and Completed By.
  - Each task has one link, because Links is a single URL field. If NMU needs several, Cecilia would change the field type.
  - Until Dec 4 a "Viewing as" menu stood in for Google sign-in (anyone could pick any role). Google sign-in replaced it on Dec 4.

- **Task assignment in the views (Nov 3, Zhang Yongyi):**
  - A user's roles are matched by Role record ID: Users → Roles against Work → Assigned Roles.
  - ~~Leadership can add notes to any task.~~ Replaced Nov 6–7: Leadership can open every task and edits (including notes) their own tasks and their managed Staff's tasks (questions 13–15).
  - "Unassigned" on Projects means an open task with no Owner, no Assigned Roles and no Assigned User Type, so nobody sees it on My work.
  - "Assigned to" lists people first, then roles, then user types. User types are shown as e.g. "All Staff" so they are not mistaken for job titles (until Nov 22: "Staff (user type)").
  - Due date order: Work → Due Date (Saved), then Day 1 − the Step's Days, then the Due Date formula.
  - The task page no longer shows the Step's default roles. It shows what the task itself is assigned to, because that is what decides who sees it.

## Team decisions

| Decision | Status |
|---|---|
| Hosting: Netlify (switched from Vercel, whose free plan is non-commercial only) | Decided (Oct 26) |
| Framework: Next.js + TypeScript | Proposed |
| Sign-in: Google sign-in, checked against the Airtable Users table | Decided (Dec 4, Team 5) and built; see CLAUDE.md > Sign-in. NMU said Google accounts work (Nov 6). Still open for handoff: NMU creates its own Google Cloud project and OAuth client (`docs/google-sign-in-setup.md`), and chooses whether to allow only NMU Workspace accounts. |
| Email sender for reminders: Gmail through NMU's Google Workspace, or a service like Resend | Open. NMU prefers fewer third-party tools. |
| Who owns the GitHub, Netlify and Airtable accounts at handoff | Open. Plan to transfer them to NMU. |
| Notes are appended as "YYYY-MM-DD · Name: text" and never overwritten, so the Notes field doubles as a simple history until there is an Activity Log table | Decided (Nov 1, Zhang Yongyi) |
| Until sign-in exists, a "Viewing as" menu picks the current user (stored in a cookie) | Decided for the demo (Nov 1, Zhang Yongyi). Removed Dec 4, replaced by Google sign-in. |
| For the instructor demo, "Viewing as" lists the 7 roles instead of people. Each role stands for one active user who holds it, so permissions follow that user's user type, as after sign-in. Where several users share a role: Program Manager = Willy Bowker, Executive Director = Taylor Brooks, Grant Writer = Jane Smith; other roles use the first active user by name (`// ASSUMPTION:` in lib/view-as-roles.ts). Removed with the rest of "Viewing as" when Google sign-in (PR #15) is merged. | Decided for the demo (Nov 11, Carmen) Removed Dec 4 with the menu. |
| Calendar (NMU asked on Nov 6 to see tasks on their calendar): each open task with a due date has an **Add to Google Calendar** link for everyone who can see the task. It opens Google Calendar's "new event" page with an all-day event on the due date, the project name and a link back to the task; the person saves it in their own calendar. No Google connection, permission or key is needed. The saved event is a copy and does not move when the due date changes. A calendar page in the app or a subscribed calendar feed can be decided after NMU's feedback. Nov 24 (Bonnie): the month calendar page `/calendar` was added; see CLAUDE.md > Calendar page. | Decided (Nov 11, Carmen) |
| Calendar sync (Catalina, Nov 18: "if that is an option, it is better to sync"): the app now adds and updates tasks on people's Google Calendars by itself through a Google service account; see CLAUDE.md and `docs/google-calendar-setup.md`. Still open: who owns the Google Cloud project and key at handoff (should be NMU), and whether NMU's Workspace admin turns on domain-wide delegation so nobody has to share their calendar. | Proposed (Nov 19, Bonnie) |
| User management (Admin → Users): Admins add people and change their name, email, user type, roles and status in the app. Nobody is deleted, only set to Inactive (tasks and history stay). Email is unique, because Google sign-in finds people by email. Dec 5 (Cecilia Ye, from Bonnie's test): email may be left empty for someone who never signs in but is assigned tasks (they cannot sign in and get no calendar events). Protection: an Admin cannot deactivate themselves, change their own user type or remove their own email, and no change may leave the app without an active Admin who has an email. Uses the existing Users fields; no new Airtable fields. Needs a signed-in Admin. | Decided (Nov 11, Carmen) |
| Roles (Users page → Roles): Admins add, rename and delete roles in the app; they are records in the Airtable Roles table, so every save goes straight to Airtable. Renaming keeps the record, so people, template steps and tasks that link to it show the new name. A role can be deleted only when no person (Users → Roles), template step (Steps → Roles) or task (Work → Assigned Roles) links to it; the server re-reads all three before deleting. Roles are not user types: a new role does not change anyone's permissions. Needs a signed-in Admin. | Decided (Nov 11, Carmen) |
| Leadership controls apply to individual tasks, not every task in a project merely because one Staff member participates. Shared template editing stays Admin-only. ~~Leaders can use template steps to create Staff tasks.~~ Replaced Nov 7: creating tasks is Admin-only. | Decided Nov 6, Carmen; updated Nov 7, Team 5 |
| Staff can read every task in every project (Q13), but only edit their own tasks. | Decided Nov 6, Carmen; widened Nov 6 by NMU |
| Use existing Managed By links for explicit teams; initialize the current teams with all Staff once, then preserve saved selections including an empty list. Do not add Team Configured. | Decided Nov 6, Carmen |
| Top navigation: Carmen's Nov 6 screenshot of the header flagged one item as wrong ("how come this exists"). It is **not** Data check (she chose to keep it). Which item did she mean? Candidates: the "Development copy" label, the "Viewing as" menu, the Templates link, or the nav wrapping onto two lines. | Nov 10 (Cecilia Ye): the nav now fits on one line: My work · Projects · Create project · **Admin ▾** (Templates, Staff teams, Data check); Leadership sees My team. Still ask Carmen if this was what she meant. |
| Project location is typed in (City, State, Venue) with suggestions from existing Sites, plus an Edit location action. | Decided Nov 6, Carmen. **Built.** It reuses the Site table and adds Site and Region records, so no new Session fields were needed. The app writes the Region field by name (`Name` in Region, `Region` in Site) because those field IDs are not in `ids.ts`; **not yet tried against Airtable.** If the Region or Site primary field turns out to be something other than plain text/a formula, creating a new site will show an error. |
| Can one site have several differently named projects at once (NMU asked Nov 20 about "Seattle University_Special Project December 2026")? Today the project name is Day 1 + site; a separate label would need a new Session field. | Open: ask Catalina. |
| Admins can delete a project and all of its tasks from the app (typing the word delete to confirm; was the project name until Nov 19). Notes and completion history are deleted with the tasks. Needs a signed-in Admin. | Decided Nov 6, Carmen. Built. Note: deleting loses the notes history that the sponsor wanted to reuse later. |
| Steps > Category was filled on Nov 6 for all 141 steps with 7 values: Outreach & Partnerships, Fundraising & Sponsorship, Volunteers & Instructors, Families & Registration, Logistics & Supplies, Communications & Marketing, Reporting & Admin. | Assumed. The names and the assignments were drafted by AI and need team confirmation. Judgment calls include the insurance paperwork (Outreach), the program outline (Logistics), the survey incentive steps (Families) and the follow-up meeting (Outreach, though it may be a lead instructor meeting). Existing Work records are not updated; only new projects copy the Category. |
| Save as template turns each task Owner into that person's role(s) (Users → Roles), added to the task's Assigned Roles. Decided Nov 6, Carmen. Still open: if an owner holds several roles, the step currently gets all of them; an owner with no role adds nothing, so such a task can still end up unassigned. Assigned User Type is not copied (Steps has no such field). | Assumed (marked `// ASSUMPTION:` in lib/templates/from-project.ts) |
| Busy week on the calendar: a week is marked busy when at least **10** open tasks are due in it (across the tasks shown: everyone's, yours or one project's). NMU did not set this number; we picked it because one NonYMCA launch has about 5 tasks in a normal week, so 10 usually means two launches overlapping or a crunch before Day 1. Ask Catalina what feels busy for the Program Manager; the number is `BUSY_WEEK_OPEN_TASKS` in `lib/month-calendar.ts`. | Assumed (Nov 30, Cecilia Ye; `// ASSUMPTION:` in the code) |
