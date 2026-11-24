# Google Calendar sync: setup

The app puts every task that has a due date on the Google Calendar of each person it is assigned to (Owner, Assigned Roles or Assigned User Type, the same rule as My work). Each task is an all-day event on its due date, titled `NMU: <task name>`, with the project, the location and a link back to the task.

Each open task's event has two **email reminders** from Google Calendar: at 9 AM seven days before the due date, and at 12 AM on the due date (in the person's calendar time zone). Done tasks have none. This covers the reminder emails NMU asked for without a separate email service.

The app keeps the events up to date by itself:

- Changing a task's due date, name or owner, moving Day 1, adding tasks or creating a project changes the calendars too.
- A task marked done stays on the calendar with a ✓ in front of the title and its reminders are removed. Reopening it brings both back.
- A task that is deleted, or no longer assigned to someone, is removed from that person's calendar.
- Changing a person's email, roles or user type in Admin → Users moves their events. A person set to Inactive loses theirs.

The sync runs right after each change in the app (it usually takes a few seconds to a minute). Changes typed straight into Airtable are picked up the next time anyone changes something in the app, or when an Admin selects **Sync calendars now** on Admin → Calendar sync (`/calendar/sync`).

The app only touches the events it created. Each event is marked with the Airtable base it came from, so the test base and NMU's real base never remove each other's events. Edits made to these events in Google Calendar are replaced at the next sync: change the task in the app instead.

Code: rules in `lib/calendar-sync.ts` (tested in `calendar-sync.test.ts`), Google calls in `lib/google/`, Admin page in `app/calendar/sync/`.

## 1. Create the app's Google account (a service account), once

A service account is a Google account for the app itself. It is free. Use a personal Gmail account or NMU's Google Workspace; school-managed accounts often block step 4.

1. Go to <https://console.cloud.google.com> and create a project, for example `nmu-onboarding`.
2. Open **APIs & Services → Library**, search for **Google Calendar API** and select **Enable**.
3. Open **IAM & Admin → Service Accounts → Create service account**. Name it `nmu-calendar-sync`. It needs no roles: select **Done**.
4. Open the new service account → **Keys → Add key → Create new key → JSON**. A `.json` file downloads. Treat it like a password: never commit it, paste it in chat or email it.
5. Note the service account's email (it ends in `.iam.gserviceaccount.com`). People share their calendars with this address.

## 2. Give the key to the app

The whole JSON file goes into one variable, `GOOGLE_SERVICE_ACCOUNT_JSON`.

- **Local development:** in `.env.local`, add one line with the file's contents on a single line, inside single quotes: `GOOGLE_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'`. Restart `npm run dev`.
- **Netlify:** Site configuration → Environment variables → Add a variable → `GOOGLE_SERVICE_ACCOUNT_JSON`, paste the file's contents, and mark it as secret. Redeploy. Netlify functions allow about 4 KB of variables in total; the key uses about 2.4 KB.
- Optional: `APP_URL` sets the address used in the "Open the task" link. Netlify's own `URL` is used otherwise, and `http://localhost:3000` locally.

## 3. Connect each person's calendar

Admin → **Google Calendar** lists everyone, their email and how many dated tasks they have. People with no email in Admin → Users get no calendar events.

**For testing (any Google account):** each person shares their calendar with the service account, once:

1. Google Calendar on a computer → Settings (gear) → Settings.
2. Under **Settings for my calendars**, pick their own calendar.
3. **Share with specific people or groups → Add people and groups**, add the service account's email.
4. Choose **Make changes to events** → Send.

Then an Admin selects **Sync calendars now**. The results table shows each calendar; "Can't find … calendar" means that person has not shared it yet.

**For NMU (Google Workspace, nobody has to share):** a Workspace super admin opens admin.google.com → Security → Access and data control → API controls → **Manage domain-wide delegation** → Add new, enters the service account's **Client ID** (on its details page in Google Cloud) and the scope `https://www.googleapis.com/auth/calendar.events`. Then set `GOOGLE_CALENDAR_DELEGATION=true` in Netlify. The app then writes to each person's own calendar directly. At handoff NMU should create the service account in its own Google Cloud project so the key belongs to NMU.

## Turning it off

Delete `GOOGLE_SERVICE_ACCOUNT_JSON`. The sync stops and each task page shows the manual **Add to Google Calendar** button again. Events already created stay in people's calendars; they can delete them, or remove the service account from their sharing settings.
