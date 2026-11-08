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
| 4 | Does Days = −1 mean Day 1 of the program or Day 2? | Open | Due date = start date − Days, so −1 is the day after the start date |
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

## Assumptions we made ourselves

- One project = one Session in Airtable, at one site, using one profile.
- Changing a profile affects only new projects. Existing projects keep their tasks.
- User types come from the **Rights** field in the Users table: Staff, Leadership or Admin.
- Dates are date-only. Pacific time is used for "today" and "overdue".
- **Views (Nov 1, Zhang Yongyi):**
  - "Due soon" means due today or within the next 7 days, to match the planned 7-day reminder.
  - ~~Staff don't see All projects yet.~~ Replaced Nov 6: NMU decided everyone sees every project (question 13).
  - Mark done / reopen and editing the link: anyone the task is assigned to (see Task assignment in CLAUDE.md), or an Admin. *(Updated Nov 3.)*
  - ~~Adding notes and opening a task page: Admin and Leadership on any task; Staff only in projects they work on.~~ Replaced Nov 6: everyone can open every task page; only people assigned to the task (and Admins) can add notes (questions 13 and 15).
  - "Reopen" clears Completed Date and Completed By.
  - Each task has one link, because Links is a single URL field. If NMU needs several, Cecilia would change the field type.
  - The "Viewing as" menu is a temporary stand-in for Google sign-in. Anyone can pick any active user, so it is for demos and testing only.

- **Task assignment in the views (Nov 3, Zhang Yongyi):**
  - A user's roles are matched by Role record ID: Users → Roles against Work → Assigned Roles.
  - ~~Leadership can add notes to any task.~~ Replaced Nov 6–7: Leadership can open every task and edits (including notes) their own tasks and their managed Staff's tasks (questions 13–15).
  - "Unassigned" on All projects means an open task with no Owner, no Assigned Roles and no Assigned User Type, so nobody sees it on My work.
  - "Assigned to" lists people first, then roles, then user types. User types are shown as e.g. "Staff (user type)" so they are not mistaken for roles.
  - Due date order: Work → Due Date (Saved), then Day 1 − the Step's Days, then the Due Date formula.
  - The task page no longer shows the Step's default roles. It shows what the task itself is assigned to, because that is what decides who sees it.

## Team decisions

| Decision | Status |
|---|---|
| Hosting: Netlify (switched from Vercel, whose free plan is non-commercial only) | Decided (Oct 26) |
| Framework: Next.js + TypeScript | Proposed |
| Sign-in: Google sign-in, checked against the Airtable Users table | Proposed. NMU said Google accounts work (Nov 6); the team still needs to confirm before we change it to Decided. |
| Email sender for reminders: Gmail through NMU's Google Workspace, or a service like Resend | Open. NMU prefers fewer third-party tools. |
| Who owns the GitHub, Netlify and Airtable accounts at handoff | Open. Plan to transfer them to NMU. |
| Notes are appended as "YYYY-MM-DD · Name: text" and never overwritten, so the Notes field doubles as a simple history until there is an Activity Log table | Decided (Nov 1, Zhang Yongyi) |
| Until sign-in exists, a "Viewing as" menu picks the current user (stored in a cookie) | Decided for the demo (Nov 1, Zhang Yongyi) |
