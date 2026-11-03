# Data Model (Airtable)

- **Base:** "No More Under Project Management", the team's development copy. Base ID `appWeOp30QnLaz2B2`.
- **Owner:** Cecilia. Do not create, rename or delete tables or fields without her approval.
- **Last checked:** Oct 30, 2026.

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
| Task Name | `fldIKVD0k1jiAXp8o` | single line text | **Added Oct 30.** Only for one-off tasks without a Step. |
| Assigned Roles | `fldzZaidk4Emf5ljP` | link → Roles | **Added Nov 2026.** Roles the task is assigned to. Copied from the Step's Roles when the task is generated, then stored on the task. Can hold several. |
| Assigned User Type | `fldCoOaDYRkSFJLz4` | multiple select | **Added Nov 2026.** Admin / Staff / Leadership. User types the task is assigned to. Not set when tasks are generated. |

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

### Roles (`tblR4C8AvPAIO0CHk`)
There are 7 roles: Program Manager, Program Assistant, Executive Director, Operations Director, Marketing Director, Grant Writer and Board Member.

| Field | ID |
|---|---|
| Role Name | `fldNacmc18RWt4NA4` |
| Users | `fldGutpV9cdEI9F7G` |
| Steps | `fldt8bYBHwmYSfWGJ` |
| Work | `fldRbk3TlmJW9v9tC` (reverse side of Work → Assigned Roles) |

### Site (`tblDwIILZBnIfCeOI`) and Region (`tblWFwS06v5MU7soB`)
These are only for display. A Site has a Program Name, a Program Location and a Region.

| Site field | ID |
|---|---|
| Program Name | `fldzbm42Bk42ybQbd` |
| Program Location | `fldK1r00OTRxKeSYh` |

## Tables the app does NOT use
- **Program Tasks:** the original 141-row import from NMU's Google Sheet. It is reference only.
- **Templates - >, Programs - >, WIP - >:** section labels in the table bar. They hold no data.
- **Instructors:** out of scope for the MVP.

## Current sample data (Oct 30)
- 1 Session: 09/17/2026, Seattle University, Template = NonYMCA
- 1 test Session: 02/26/2027, Seattle University, Template = NonYMCA, with 141 Work records. It is used only for running tests. Keep its data.
- 141 Work records, all in that session. Owner is not set yet.
- 2 test users:
  - user1@example.com: Program Manager, Admin, Active
  - user2@example.com: Grant Writer, Staff, Active
- The YMCA template has no steps yet (see `open-questions.md`)

## Rules
- **Generating tasks:**
  - An admin picks a Site, a Template and a Day 1 date. Only Admins may do this, and the server checks it.
  - Until sign-in exists (build stage 4), project creation works only in local development. It is turned off on Netlify.
  - The same Site + Template + Day 1 means the same project. If that Session already exists, do not create another one. Only create the Work records it is missing.
  - A new Session gets Start Date = Day 1, Site, Template, Duration (Days) = 5 and Status = Not started.
  - For each Step in the Session's Template, create one Work record that links the Step and the Session.
  - Set Assigned Roles to all of the Step's Roles. Leave Owner and Assigned User Type empty.
  - Set Due Date (Saved) to Day 1 − the Step's Days, so later edits to the Template do not change existing projects.
  - Do not create a second Work record for the same Step and Session (so running it twice is safe).
  - Write in batches of at most 10 records.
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
