# Build Brief: NMU Onboarding Management System (MVP)

INFO 492 Team 5: Bonnie Zhang, Cecilia Ye, Yurun Wang, Carmen Liu
Sponsor: No More Under (NMU)
Draft v0.1, Oct 24 2026

This brief has six parts, in order: discovery, framing, requirements, design inputs, technical decisions, and ground rules for the AI. Open questions are in `open-questions.md`. Read both before you start.

---

## 1. Discovery

### Who NMU is
No More Under is a nonprofit that teaches water safety and swim lessons to kids. This project is for the **Collegiate Swim Safely Series**: college swim teams teach a 5-day program at a host site, such as a YMCA or a community pool.

### How it works today
- Every new site or program launch ("onboarding") has about **141 tasks**. They run from about 4 months before Day 1 to about 2 months after.
- The tasks are tracked in a **Google Sheet**. The reminders live on **one person's calendar**, the Program Manager's.
- 3–4 staff share the work, and several launches often run at the same time.
- The Program Manager is involved in **78 of the 141 tasks**.
- Swim Safely is growing from **6 sites to 13** by the end of 2027.

### Pain points (from the RFP and NMU)
- No backup. If the Program Manager is away, nobody knows what is due.
- Limited shared visibility. Others can't easily see where each launch stands.
- No history. What was learned at one site is lost by the next launch.

### Users
| User type | Who | What they need |
|---|---|---|
| Staff | Program Manager, Program Assistant, other NMU staff | Their own tasks across all launches, what's due and what's overdue, a place to mark tasks done and add notes |
| Leadership | Executive Director and other leaders | Every launch at a glance, and which ones are behind |
| Admin | 1–2 NMU staff | Create projects, manage users and roles, and edit site-type profiles and their steps |

Partners (host sites, coaches, athletes, families) do **not** log in for now. NMU staff update tasks for them.

### What NMU already told us
- Task lists differ by site type. For example, YMCA sites register families themselves, so those registration steps don't apply.
- Step order and timing should be set by admins, not hard-coded.
- NMU wants history kept so they can "repeat what worked well, adjust what didn't."
- Automatically creating Google Drive folders is a future enhancement. For now, tasks and projects just link to Drive.

---

## 2. Framing

### Opportunity statement
No More Under has the opportunity to turn every program launch into a shared, repeatable process for its staff, in order to grow Swim Safely from 6 to 13 sites without depending on one person.

### System description
Today, every Swim Safely launch depends on one person: 141 tasks live in a Google Sheet, and the reminders live on the Program Manager's calendar. We propose a shared web app built on NMU's existing Airtable. Staff enter a program date, and the app creates every task with an owner and a due date. Each person sees one work list with email reminders, leaders see every launch, and completed tasks are saved for next time.

### Key definitions
- **Site-type profile (template):** a reusable list of steps for one kind of site, such as `YMCA` or `NonYMCA`. Admins maintain these.
- **Step:** one item in a profile. It has a short description, a long description, a default role, and a **Days** offset from the program start date.
- **Project:** one program at one site. In Airtable this is a **Session** (start date, site, profile).
- **Task (Work):** one step, created for one project. It has an owner, a due date, a status, notes and links.
- **History:** completed tasks, notes and changes stay with the project, so the next launch at that site can look back at them.

### Constraints
- **Airtable is the system of record.** The app reads and writes Airtable through its API, so staff do not need Airtable seats.
- Keep the number of outside services small. NMU runs on Google Workspace (email, calendar, Drive).
- NMU staff must be able to maintain the app after handoff without a developer.
- This is an MVP for a class. The deadline is **early December 2026**.

---

## 3. Requirements

### Must have
1. As **any NMU user**, I can sign in, and I only see what my user type allows.
2. As an **admin**, I can create a project by choosing a site, a site-type profile and a start date. The app then creates one task for every step in that profile, with a due date and a default owner.
3. **Due date rule:** due date = program start date − Days. A positive Days value means before the start date, and a negative value means after it. Dates are **date-only** (see the technical decisions in section 5).
4. As **staff**, I see **My work list**: my open tasks across all active projects, sorted by due date, with overdue and due-soon tasks marked.
5. As **leadership or admin**, I see **All projects**: every active project with its start date, profile, progress and number of overdue tasks. This view stays separate from My work list.
6. As **staff**, I can open a task, change its status, mark it done, and add a note or a link (such as a Drive link).
7. As **any user**, I can open a project page that shows all its tasks and its history (who completed what, and when, plus notes).
8. As an **admin**, I can add, edit and reorder steps in a site-type profile, and add a new profile. Changes affect **new** projects only.
9. At least **two site-type profiles** work end to end: `NonYMCA` (has data now) and `YMCA` (steps still being confirmed; see the parking lot).

### Should have
10. **Email reminders:** the task owner gets an email one week before the due date and on the due date.
11. As an **admin**, I can reassign a task to a different person, or add a one-off task that is not in the profile.
12. As an **admin**, I can change a project's start date, and open tasks move with it.
13. As an **admin**, I can add, deactivate and change the roles of users.

### Could have (only if time allows)
14. **Dependencies:** a task can show "waiting on" another task. Display only; don't block anything.
15. A "last time at this site" panel that shows the dates and notes from the previous project at the same site.

### Not in this MVP
- Logins for hosts, coaches, athletes or families
- Family registration (it stays in NMU's existing Airtable)
- Text messages, a mobile app, and budget or fundraising tracking
- Creating Google Drive folders automatically
- Suggesting better timing from past data

### How we'll know it works (RFP success metrics)
- Creating a project generates an accurate timeline for 2–3 site-type profiles.
- Users with permission can see both their own work list and all projects.
- NMU staff can use and maintain the app without a developer.

---

## 4. Design inputs
- **Colors:** *(updated Nov 4)* match NMU's website: navy `#2C3185`, sky blue `#3EBFEF`, text `#181D26`, light blue-gray backgrounds. Fonts: Montserrat (headings) and Lato (body). Use red only for overdue tasks. See CLAUDE.md > Design.
- **Look:** simple and plain, like a clean admin tool. Avoid heavy card grids, gradients or decorative icons. Use tables and lists where they fit.
- **Font:** a system sans-serif, such as Inter or Arial.
- **Screens to start with:** My work list, All projects, Project page, Task detail, and Admin (profiles and steps, users). These match the sketches in our mid-term deck.
- It must work on a laptop browser. It only needs to work well enough on a phone.
- No logo for now.

---

## 5. Technical decisions (made by the team)

| Decision | Choice |
|---|---|
| Code | GitHub, private repo `nmu-onboarding` (owner: Cecilia) |
| Framework | **Next.js** (App Router) with TypeScript |
| Hosting | **Netlify** (free plan), which auto-deploys from `main`. We chose it over Vercel because Vercel's free plan is for personal, non-commercial use only. |
| Data | NMU's **Airtable** base, through the Airtable Web API. No other database. |
| Airtable access | A personal access token, used **only on the server**: in API routes or server actions, never in browser code |
| Sign-in | Proposed: **Sign in with Google** through Auth.js (NextAuth). A user may sign in only if their email is in the Airtable **Users** table with Status = Active. Their **Rights** field gives their user type (Staff, Leadership or Admin). *(The team should confirm this.)* |
| Email reminders | Proposed: a **Netlify scheduled function** runs once a day, finds tasks that are due in 7 days or due today, and sends the emails. Which email sender to use is still open (see the parking lot). |
| Secrets | Only in `.env.local` (which git ignores) and in Netlify's environment variables. The AI lists the variable **names**, and the team fills in the values. |

### Airtable base (current tables)
- **Users:** Email, First Name, Last Name, Status, Rights, Roles
- **Roles:** Role Name, Status, Users, Steps, Templates
- **Template List:** YMCA, NonYMCA → Steps
- **Steps:** Short Description, Long Description, Days, Template, Roles, Dependancies (self-link; note that it is spelled this way in Airtable), ID
- **Region**, **Site** (Program Name, Region, Program Location), **Instructors**
- **Session:** Session Name, Start Date, Duration, End Date, Site, Status, Program Hours, Instructors
- **Work:** Steps, Session, Days (lookup), Start Date (lookup), Due Date (formula), Completed Date, Status, Notes, Assignee (role lookup)

### Changes we plan to make to the base (NMU says changes are OK)
- Add **Session → Template** (a link), so each project knows its profile.
- Add these fields to **Work:**
  - **Owner:** a link to Users
  - **Completed By:** a link to Users
  - **Links:** a URL field
  - **Task Name:** for one-off tasks that have no Step
- Add **Drive Folder** (a URL) to **Session**.
- Possibly add an **Activity Log** table (Work, User, Action, Note, Timestamp) to hold history.
- Fix the Due Date timezone: compute due dates as date-only strings in the app, or turn on GMT in the Airtable field settings.

The AI should propose the exact field changes first and wait for us to make them in Airtable. It should not change the schema itself.

---

## 6. Ground rules for the AI
1. **Ask questions first.** Before you plan, tell us what is unclear or contradictory in this brief and the parking lot.
2. **Propose a plan before building anything.** Break it into stages, and check the plan against the Must haves.
3. **Build in stages, Must haves first.** At the end of each stage, tell us how to check it, and wait for our OK.
4. **Don't add features we didn't ask for.** If something seems missing, ask.
5. **Don't guess about the parking lot.** If a step depends on an open question, ask, or use the stated assumption and label it in the code and in the docs.
6. **Never put secrets in code, commits or chat.** Never ask us to paste a token into the chat.
7. Keep it simple enough that NMU staff can maintain it. Prefer fewer dependencies, plain code and clear names.
