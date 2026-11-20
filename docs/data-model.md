# Data Model (Airtable)

- **Base:** "No More Under Project Management", the team's development copy. Base ID `appWeOp30QnLaz2B2`.
- **Owner:** Cecilia. Do not create, rename or delete tables or fields without her approval.
- **Last checked:** Oct 30, 2026 (field IDs). Sample data was last checked on Nov 6, 2026 from CSV exports.

**Nov 6 update:** Carmen authorized adding task type, state and city fields directly to the development base. The four IDs below were checked against the development schema. This exception applies to those fields; it does not change Cecilia's general ownership of the data model.

The IDs below are stable even if someone renames a field, so prefer IDs in code. Put them in one config file, not scattered through the code.

## How the tables connect

```
Template List ──< Steps >── Roles >──< Users
      │             │
      │             └──< Work >── Session >── Site >── Region
      └──────────────────────────────┘ (Session.Template)
```

- A **Template** (site-type profile) has many **Steps**.
- A **Session** (a project: one program at one site) uses one Template.
- Creating a project means making one **Work** record for each Step in the Session's Template.
- Each Step names one or more default **Roles**. A new Work record copies them into **Assigned Roles**. A Work record can also be assigned to people (**Owner**) and user types (**Assigned User Type**). See "Task assignment" in `CLAUDE.md`.

## Tables the app uses

### Session (`tblHuAl8KOoSn2riB`): a project
| Field | ID | Type | Notes |
|---|---|---|---|
| Session Name | `fld7G1Q8ADZchcswF` | formula | Display name, e.g. "09/17/2026 - Seattle WA - Seattle University" |
| Start Date | `fldC9GdZKNI8hM4Wk` | date | Day 1 of the program |
| Duration (Days) | `fld675KFODY3emHPc` | number | |
| End Date | `fldOmOOyPh4BI5wup` | formula | Start Date + Duration |
| Site | `fld2VYwvInb8CZ5IL` | link → Site | |
| Status | `fldbgzNr0iISIxc3P` | single select | Not started / In progress / Complete |
| Template | `fldbsR0dopdseK77l` | link → Template List | **Added Oct 30.** One per session. |
| Drive Folder | `fldOrosuDWfgRgah6` | URL | **Added Oct 30.** |
| Work | `fld09HQz1ax0eIVg7` | link → Work | The session's tasks |

### Work (`tbl4n4JDieWgeBefL`): a task within a project
| Field | ID | Type | Notes |
|---|---|---|---|
| Unique | `fldMdq4Tqhd8mC0uJ` | formula | Session + step name |
| Steps | `fldUcSXknZFtR4G78` | link → Steps | Empty for one-off tasks |
| Session | `fldfubYtA3Xl5OR3Q` | link → Session | |
| Start Date (from Session) | `fld9eR0elC2vuvMQd` | lookup | |
| Days (from Steps) | `fldhsiTBRFmelPXjO` | lookup | |
| Due Date | `fldKQ10tVD2NnIyBX` | formula | Start Date − Days. See "Dates" below. It reads the Step's current Days, so it changes if someone edits the Step later. |
| Due Date (Saved) | `fldTxv8123Y5KJJaY` | date | **Added Nov 2026.** ISO format, no time. The due date saved on the task when it is generated (Day 1 − Days). Editing the Step later does not change it. Empty on tasks created before Stage 2. |
| Completed Date | `fldkrn8hRTAGdJ39r` | date | **Marking a task done means setting this field.** |
| Status | `fldsdsinC80r4qK2C` | formula | "Complete" if Completed Date is set, otherwise "Not Complete". Read-only. |
| Assignee | `fldA3tojbvMWDD5zN` | lookup | The step's default **roles** (not people) |
| Notes | `fldv1Uqshn7GDg2yn` | long text | |
| Owner | `fld2vokRyAtHBPv65` | link → Users | **Added Oct 30.** People the task is assigned to directly. Can hold several. Empty on newly generated tasks. |
| Completed By | `fldHoxthCtxAGEiQi` | link → Users | **Added Oct 30.** |
| Links | `fldmahr3GQ5tdy1i4` | URL | **Added Oct 30.** |
| Task Name | `fldIKVD0k1jiAXp8o` | single line text | **Added Oct 30.** One-off task name, or a project-specific name override. Takes priority over the Step name so editing a task never changes its template. |
| Assigned Roles | `fldzZaidk4Emf5ljP` | link → Roles | **Added Nov 2026.** Roles the task is assigned to. Copied from the Step's Roles when the task is generated, then stored on the task. Can hold several. |
| Assigned User Type | `fldCoOaDYRkSFJLz4` | multiple select | **Added Nov 2026.** Admin / Staff / Leadership. User types the task is assigned to. Not set when tasks are generated. |
| Category | `fldtFPi45BFLg56wP` | single line text | Task type snapshot copied from the Step for new tasks. Blank remains uncategorized. |
| Attachments | `flddXKUokuYS3OSso` | attachment | **Added Nov 2026 (Yurun).** Files uploaded on the task page, at most 5 MB each, through Airtable's upload API (server only). Removing a file rewrites this field with the remaining files. See CLAUDE.md > Decision status > Task attachments. |

### Steps (`tblTfzH1D0gFlIIMj`): one step in a template
| Field | ID | Type | Notes |
|---|---|---|---|
| Unique | `fldYQ9q41fkYs28LR` | formula | e.g. "NonYMCA-1 \| 112" |
| Short Description | `fldTJn2vK3znSt5eL` | text | The task name shown in the app |
| Long Description | `fldb9BQK2pjVDXpxY` | long text | |
| Days | `fldm7SX2GU0BWCnR6` | number | Positive = days before Day 1; negative = days after |
| Template | `fldNqTUaWMNzORpkv` | link → Template List | |
| Roles | `fldWasJaxOcvQRtBy` | link → Roles | Default role(s) |
| Dependancies | `fldSObcIfTgNubHkV` | link → Steps | Steps that must finish first (spelled this way in Airtable) |
| From field: Dependancies | `fldagvsQTH27bTGLn` | link → Steps | Reverse side of Dependancies |
| ID | `fldGIvUvKWcTV1wSt` | autonumber | |
| Category | `fldd8ysEzXyTvohTn` | single line text | Default task type. Suggested values: Administrative, Funding, Shipping, Materials. Custom values are allowed. |

### Template List (`tblVHwcBWYY6dq6T4`): site-type profiles
| Field | ID | Notes |
|---|---|---|
| List Name (Unique) | `fldHh4EUnhHvYP3e3` | Currently `YMCA` and `NonYMCA` |
| Status | `fld0APnVkzJY2kTbi` | Active / Inactive |
| Steps | `fld7ew8xm6grpPueD` | link → Steps |

### Users (`tblp7vKNDescjPhRt`)
| Field | ID | Notes |
|---|---|---|
| Email Address | `fldd7msIauIyXTdyC` | Used for sign-in |
| First Name / Last Name | `fldBwj0gww7F6qchZ` / `fldfhg2FCTpIBPb34` | |
| Status | `fldaa2b8OvaXa7XUg` | Only **Active** users may sign in |
| Rights | `fldScNGNRbY48p8Gk` | Single select. User type: Admin / Leadership / Staff. One per user. |
| Roles | `fldPizlgqXQHp4TB4` | link → Roles |
| Managed By | `fld7hbuah39GtT1v5` | link → Users. **Added Nov 2026.** The Leadership user(s) who manage this person. Can hold several. |
| From field: Managed By | `fld4oYftRvEIikEt1` | link → Users. Reverse side of Managed By (the people this user manages). |

**Team access (Nov 6, Carmen):** Staff.Managed By stores explicit Leadership memberships. A leader can add/remove members from their own list; Admin can maintain any list. One-time initialization gives each current leader the current Staff members. Subsequent reads use only saved links, so an empty list remains empty. No Team Configured field is added. Other managers' links are preserved when saving one list. Staff task scope is evaluated through all three task assignment rules, not by changing the Staff's task ownership.

Project/Session has no individual owner field. Participation in a project grants Staff read-only access to other project tasks; it does not grant Leadership full control of the entire project. Template List is shared and remains Admin-managed.

### Roles (`tblR4C8AvPAIO0CHk`)
There are 7 roles: Program Manager, Program Assistant, Executive Director, Operations Director, Marketing Director, Grant Writer and Board Member.

| Field | ID |
|---|---|
| Role Name | `fldNacmc18RWt4NA4` |
| Users | `fldGutpV9cdEI9F7G` |
| Steps | `fldt8bYBHwmYSfWGJ` |
| Work | `fldRbk3TlmJW9v9tC` (reverse side of Work → Assigned Roles) |

### Site (`tblDwIILZBnIfCeOI`) and Region (`tblWFwS06v5MU7soB`)
A Site has a Program Name, a Program Location, State, City and a Region (link). The app creates Site and Region records when a project is given a new location. Region's `Name` is like `Seattle WA`. Site's State and City were filled on Nov 6 for the four sample sites.

| Site field | ID |
|---|---|
| Program Name | `fldzbm42Bk42ybQbd` |
| Program Location | `fldK1r00OTRxKeSYh` |
| State | `fldj1dZkitpQG7AhI` |
| City | `fldNJOn8oS7O9gBkp` |

Filters read Program Name, State and City from the linked Site. They do not infer a city from Region or parse Program Location. Missing values appear as **Not set**. The Region table field `Name` and the Site field `Region` are written by name because their IDs are not recorded here yet.

## Tables the app does NOT use
- **Program Tasks:** the original 141-row import from NMU's Google Sheet. It is reference only.
- **Templates - >, Programs - >, WIP - >:** section labels in the table bar. They hold no data.
- **Instructors:** out of scope for the MVP.

## Current sample data (checked Nov 6 from CSV exports)

The field names in the Users, Steps and Work exports match this document. Field IDs were not re-checked on Nov 6. All names and emails are made up.

- **3 Sessions**, all at Seattle University with Template = NonYMCA, each with 141 Work records (423 in total). None is completed; 2 tasks have notes.
  - **09/17/2026:** the original project. Owner is set on every task and matches the original Program Raw Data exactly (141 of 141). Assigned Roles and Due Date (Saved) are empty.
  - **02/26/2027:** a test project used only for running tests. Keep its data. Its Owners are Willy Bowker, Jane Smith and Taylor Brooks, so they do **not** match the original data.
  - **01/01/2099:** a test project created by the app's Create project page (Stage 2). It has Assigned Roles and Due Date (Saved) on every task and no Owner. Mark it Complete when testing is done, because it stays on the Projects page while active.
- **Steps:** 141, all in NonYMCA. Names, order, Roles and Days match the original Program Raw Data in all 141 rows. Every Days value is filled. 23 steps list more than one role, 4 steps have Days = −1, and 1 step has a dependency (NonYMCA-24 depends on NonYMCA-4). **Category is empty on every Step and every Work record**, so the task type filter has nothing to show until types are assigned.
- **Users (9):** Willy Bowker (Admin, Program Manager), Jordan Ellis (Admin, Program Manager), Sam Okafor (Admin, Program Assistant), Taylor Brooks (Leadership, Executive Director), Morgan Patel (Leadership, Operations Director), Riley Chen (Leadership, Marketing Director), Jane Smith (Staff, Grant Writer), Casey Nguyen (Staff, Grant Writer), Avery Stone (Staff, Board Member). All are Active.
  - Willy and Jane are the original test users (user1 and user2 at example.com). The original data has no tasks for them.
  - **Only 2 of 9 users have an Email Address** (Willy and Jane). Email Address is the primary field, so linked users without one show as "Unnamed record". Sign-in will match on email, so the others need one first.
  - **Managed By is empty for all users.** The one-time team initialization decided on Nov 6 has not been done in this base yet.
- The YMCA template has no steps yet (see `open-questions.md`).

### The original data (Program Raw Data, Nov 6)
The team's earliest and complete data: 141 tasks, each with a Timeline label, a Role and a named Owner. It has no task type, due date or notes, and every status is "Not Started".

- Each role has one fixed person in the original data: Program Manager = Jordan Ellis (78 tasks), Program Assistant = Sam Okafor (47), Executive Director = Taylor Brooks (16), Marketing Director = Riley Chen (14), Operations Director = Morgan Patel (8), Grant Writer = Casey Nguyen (2) and Board Member = Avery Stone (1). 23 tasks have more than one owner.
- Timeline labels become Days like this: 4 months prior = 112, 3 months = 84, 2 months = 56, 6 weeks = 42, 5 weeks = 35, 4 weeks = 28, 3 weeks = 21, 2 weeks = 14, 1 week = 7, 5, 4 and 2 days = 5, 4 and 2, Program day 1 = 0, Program day 2 = −1, day 3 = −2, day 4 = −3, day 5 = −4, 3 days post = −8, 5 days post = −10, 1 week post = −12, 2, 3 and 4 weeks post = −19, −26 and −33, 2 months post = −61.
- "Post" labels count from the end of the program, which is Day 1 plus the 5-day Duration. For example 3 days post = −(5 + 3).
- The app stores only Days, not the Timeline label. "4 months prior" is 112 days (16 weeks).

## Rules
- **Deleting a project (Nov 6, Carmen):** only an Admin, and only in local development until sign-in exists. The app deletes the project's Work records first, then the Session, in batches of 10. It first asks the Admin to type the word delete (the full project name until Nov 19), and it refuses if any task is also linked to another project. Notes and completion history on those tasks are deleted with them. Deleting a project does not delete a Site record.
- **Generating tasks:**
  - An admin picks a Site, a Template and a Day 1 date. Only Admins may do this, and the server checks it.
  - Until sign-in exists (build stage 4), project creation works only in local development. It is turned off on Netlify.
  - **Decided Nov 6 by Carmen:** the same Site + Template + Day 1 means the same project. If it already exists, do not create or change any Work records. Offer **View project details** or **Skip**. Extra tasks can be added explicitly through project details, subject to permissions.
  - A new Session gets Start Date = Day 1, Site, Template, Duration (Days) = 5 and Status = Not started.
  - For each Step in the Session's Template, create one Work record that links the Step and the Session.
  - Set Assigned Roles to all of the Step's Roles. Leave Owner and Assigned User Type empty.
  - Set Due Date (Saved) to Day 1 − the Step's Days, so later edits to the Template do not change existing projects.
  - Copy Step.Category into Work.Category.
  - Do not create a second Work record for the same Step and Session (so running it twice is safe).
  - Write in batches of at most 10 records.
- **Editing templates:**
  - Template.Steps stores the ordered list used for future projects.
  - Edited steps are saved as new Steps records; historical Steps referenced by Work are retained. Removing a step unlinks it from the current template without deleting its old record.
  - Dependencies on revised steps are copied and remapped before publishing the template's complete ordered list. Unchanged independent steps are reused.
  - Saving a template does not write to Work or Session. Existing task names, instructions, dates, assignments, completion and notes stay intact.
  - **Decided Nov 6 by Carmen:** renaming a template updates the displayed template name on existing projects. Project names and task content stay intact.
  - Template saving is Admin-only and available only in local development until secure sign-in exists.
- **Dates:**
  - Treat all dates as `YYYY-MM-DD`.
  - Read Start Date and Days, and calculate due dates in the app. Don't rely on how Airtable displays the Due Date formula, because it can show one day early because of time zones.
- **Single links:**
  - Session.Template and Work.Completed By each hold one record.
  - The app must enforce this, because the Airtable field allows several.
  - Work.Owner, Work.Assigned Roles, Work.Assigned User Type and Users.Managed By can hold several.

## Still to do in Airtable (manual)
- [x] Rights changed to single select with Admin, Leadership and Staff; test users set (Oct 30).
- [x] Work → Due Date → Formatting: ISO date format and GMT time zone turned on (Oct 30).
- [ ] Optional: turn off "Allow linking to multiple records" on Session.Template and Work.Completed By.
- [ ] Import the YMCA steps after NMU confirms them.
- [x] **Dropped Nov 6:** the three Session fields (`Program Name`, `State`, `City`) are not needed. A project's typed location is stored as a Site (Program Name, State, City, Region link) instead.

