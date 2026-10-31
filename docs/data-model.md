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
- Each Step names one or more default **Roles**. Stage 2 uses the first Role and assigns all Active Users linked to it; a Work record can have multiple Owners.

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
| Due Date | `fldKQ10tVD2NnIyBX` | formula | Start Date − Days. See "Dates" below. |
| Completed Date | `fldkrn8hRTAGdJ39r` | date | **Marking a task done means setting this field.** |
| Status | `fldsdsinC80r4qK2C` | formula | "Complete" if Completed Date is set, otherwise "Not Complete". Read-only. |
| Assignee | `fldA3tojbvMWDD5zN` | lookup | The step's default **roles** (not people) |
| Notes | `fldv1Uqshn7GDg2yn` | long text | |
| Owner | `fld2vokRyAtHBPv65` | link → Users | **Added Oct 30.** Multiple linked users are supported; 23 source tasks have multiple owners. |
| Completed By | `fldHoxthCtxAGEiQi` | link → Users | **Added Oct 30.** |
| Links | `fldmahr3GQ5tdy1i4` | URL | **Added Oct 30.** |
| Task Name | `fldIKVD0k1jiAXp8o` | single line text | **Added Oct 30.** Only for one-off tasks without a Step. |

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

### Roles (`tblR4C8AvPAIO0CHk`)
There are 7 roles: Program Manager, Program Assistant, Executive Director, Operations Director, Marketing Director, Grant Writer and Board Member.

| Field | ID |
|---|---|
| Role Name | `fldNacmc18RWt4NA4` |
| Users | `fldGutpV9cdEI9F7G` |
| Steps | `fldt8bYBHwmYSfWGJ` |

### Site (`tblDwIILZBnIfCeOI`) and Region (`tblWFwS06v5MU7soB`)
These are only for display. A Site has a Program Name, a Program Location and a Region.

## Tables the app does NOT use
- **Program Tasks:** the original 141-row import from NMU's Google Sheet. It is reference only.
- **Templates - >, Programs - >, WIP - >:** section labels in the table bar. They hold no data.
- **Instructors:** out of scope for the MVP.

## Current sample data (Oct 31)
- 1 Session: 09/17/2026, Seattle University, Template = NonYMCA
- 141 Work records, all in that session. Owners were reconciled to the sample workbook; 23 tasks have multiple owners.
- 9 Users: 3 Active sample records (Admin, Staff and Leadership) and 6 Inactive owner placeholders without email addresses.
- The YMCA template has no steps yet (see `open-questions.md`)

## Rules
- **Generating tasks:**
  - For each Step in the Session's Template, create one Work record that links the Step and the Session.
  - Set Owner to all Active users linked to the Step's first Role. If no Active user has that role, leave Owner empty and flag the task for an admin.
  - Do not create a second Work record for the same Step and Session (so running it twice is safe).
  - Write in batches of at most 10 records.
- **Dates:**
  - Treat all dates as `YYYY-MM-DD`.
  - Read Start Date and Days, and calculate due dates in the app. Don't rely on how Airtable displays the Due Date formula, because it can show one day early because of time zones.
- **Link cardinality:**
  - The app writes one Site and one Template to each Session, although Airtable allows multiple links.
  - Work.Owner supports multiple Users. Work.Completed By is set to one User.
  - Repeating the same Site + Template + Day 1 resumes the matching Session and creates only missing Step tasks.

## Still to do in Airtable (manual)
- [x] Rights changed to single select with Admin, Leadership and Staff; test users set (Oct 30).
- [x] Work → Due Date → Formatting: ISO date format and GMT time zone turned on (Oct 30).
- [ ] Optional: turn off "Allow linking to multiple records" on Session.Template and Work.Completed By. Keep it enabled on Work.Owner.
- [ ] Import the YMCA steps after NMU confirms them.
