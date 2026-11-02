# Open Questions (Parking Lot)

Open questions and working assumptions. Update this file whenever NMU answers something.

Each item has a status:
- **Open:** waiting for NMU
- **Assumed:** we picked an answer for now; NMU should check it
- **Decided:** settled

## Questions for NMU

| # | Question | Status | What we assume for now |
|---|---|---|---|
| 1 | YMCA profile: should Steps 40, 43, 44, 74, 85 and 116 be removed? These are registration steps the Y handles. | Open | They are removed in our draft YMCA import |
| 2 | At YMCA sites, does NMU still contact families? This affects Steps 77, 78, 79, 83, 84, 91, 95, 98, 100, 103, 111, 121 and 130. | Open | Kept |
| 3 | Step 75: how is the family or athlete list handled at YMCA sites? | Open | Kept as is |
| 4 | Does Days = −1 mean Day 1 of the program or Day 2? | Open | Due date = start date − Days, so −1 is the day after the start date |
| 5 | Who owns a step that lists more than one role? | Open | The first role listed. An admin can reassign the task. |
| 6 | Which steps must finish before others can start (dependencies)? | Open | Display only. The MVP doesn't block anything. |
| 7 | Should partner-site staff ever log in? | Open | No. Only NMU staff log in. |
| 8 | Which staff person covers which role? | Open | An admin assigns roles in the Users table |
| 9 | Should email reminders come from an NMU Google account? Who should get copied? | Open | Remind the task owner 7 days before and on the due date |
| 10 | If a start date changes, should completed tasks keep their old dates? | Assumed | Only open tasks move |
| 11 | When is a project "done"? | Assumed | When an admin marks the Session Complete |

## Assumptions we made ourselves

- One project = one Session in Airtable, at one site, using one profile.
- Changing a profile affects only new projects. Existing projects keep their tasks.
- User types come from the **Rights** field in the Users table: Staff, Leadership or Admin.
- Dates are date-only. Pacific time is used for "today" and "overdue".
- **Views (Nov 1, Zhang Yongyi):**
  - A task with several Owners appears on each owner's My work list. The data model says one owner per task, but the sample data has some tasks with several.
  - "Due soon" means due today or within the next 7 days, to match the planned 7-day reminder.
  - Staff don't see All projects yet, because the "admin turns it on" switch doesn't exist.
  - Mark done / reopen and editing the link: the task's owner or an Admin.
  - Adding notes: Admin and Leadership on any task. Staff on tasks in projects where they own at least one task.
  - "Reopen" clears Completed Date and Completed By.
  - Each task has one link, because Links is a single URL field. If NMU needs several, Cecilia would change the field type.
  - The "Viewing as" menu is a temporary stand-in for Google sign-in. Anyone can pick any active user, so it is for demos and testing only.

## Team decisions

| Decision | Status |
|---|---|
| Hosting: Netlify (switched from Vercel, whose free plan is non-commercial only) | Decided (Oct 26) |
| Framework: Next.js + TypeScript | Proposed |
| Sign-in: Google sign-in, checked against the Airtable Users table | Proposed |
| Email sender for reminders: Gmail through NMU's Google Workspace, or a service like Resend | Open. NMU prefers fewer third-party tools. |
| Who owns the GitHub, Netlify and Airtable accounts at handoff | Open. Plan to transfer them to NMU. |
| Notes are appended as "YYYY-MM-DD · Name: text" and never overwritten, so the Notes field doubles as a simple history until there is an Activity Log table | Decided (Nov 1, Zhang Yongyi) |
| Until sign-in exists, a "Viewing as" menu picks the current user (stored in a cookie) | Decided for the demo (Nov 1, Zhang Yongyi) |
