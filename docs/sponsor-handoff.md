# NMU Onboarding: handoff to No More Under

For Catalina and whoever looks after the app at NMU. This document covers what the app needs to run, how much it costs, who can help, and what to check before staff start using it. Technical setup steps are in the [README](../README.md#deploy-from-nothing).

## What NMU will own

After handoff, NMU owns every account below. Nothing depends on a student's personal account.

| Service | What it does for the app | Who at NMU should own it | Secret it holds |
|---|---|---|---|
| **GitHub** | Keeps the app's code and its history | The person who looks after NMU's IT (NMU decides) | None in the code |
| **Netlify** | Hosts the website and rebuilds it when the code changes | The same person | The Airtable token and Google keys, as environment variables |
| **Airtable** | Stores all the data: users, templates, projects, tasks | Catalina (already uses Airtable) | The Airtable token |
| **Google Cloud** (with NMU's Google account) | Google sign-in, and the calendar sync that sends reminder emails | NMU's Google Workspace admin | The sign-in client secret; the calendar key file |

**Where secrets are kept:**
- In NMU's password manager, and in Netlify's environment variables. They never go in email, chat, the code, or a shared document.
- Give access to as few people as possible: the account owner and one backup.
- When someone with access leaves NMU:
  - Create a new Airtable token, a new Google client secret and a new calendar key.
  - Replace them in Netlify.
  - Delete the old ones.

**Who can use the app:** only people whose Google email is on an Active row in Admin → Users. Their Access (Admin, Staff or Leadership) decides what they can do. To remove someone, set them to Inactive. They are locked out at their next click, even if they are still signed in.

## What it costs

We cannot predict exact use, but the app is small: about 141 tasks per new site, and around 13 sites by the end of 2027 (about 1,800 tasks).

| Service | Plan | Cost | Notes |
|---|---|---|---|
| Netlify | Free | $0 | The free plan has 300 credits a month, and each update of the live site uses 15, so about 20 updates a month if nothing else used credits (web traffic and server time also use a few). If credits run out, the site pauses until the next month. Normal use is a few updates a month. The free plan has one member, and builds a private repository only for one linked Git contributor; a public repository, or the Pro plan ($20 a month), removes that limit. |
| Airtable | **Team plan needed** | $24 per editor per month ($20 billed yearly). With Airtable's 50% nonprofit discount: $12 per editor per month. | The **Free plan is not enough**. It allows 1,000 records per base and 1,000 API calls per month; the app makes several calls on every page. The Team plan allows 50,000 records and 100,000 API calls a month. Only people who own or edit the base in Airtable are billed; staff who only use the app need no Airtable seat. Check NMU's current plan in Airtable under the workspace's **Billing** page, and apply for the nonprofit discount through Airtable's nonprofit application. |
| Google Cloud | Free | $0 | Google sign-in and the Calendar API cost nothing at NMU's size. |
| Google Workspace | NMU's existing account | No extra cost | |
| GitHub | Free | $0 | |
| AI tokens | None | $0 | The app does not use AI. If NMU later uses an AI coding tool to change the app, that tool has its own subscription. |

## Future support

- **Questions about the app:** Cecilia Ye, ceciliaye0509@gmail.com, with no end date.
- **Showcase:** Team 5 will not take part in the showcase for now.
- **For changes after handoff**, the [README](../README.md) explains how the app is built, and [CLAUDE.md](../CLAUDE.md) holds every decision and the rules an AI coding assistant should follow.

## Security

**What we did:**
- **Sign-in:** everyone signs in with Google, and the app asks Google only for name and email. A person gets in only if their verified email is on exactly one Active row in Users with an Access set. Nobody is added automatically.
- **Server-side permission checks:** every page and every save checks permissions on the server. For every save the app reads the Users table again first, so taking someone's access away works at once. The rules have automated tests.
- **Secrets stay on the server:** the Airtable token and Google keys live only in Netlify's environment variables and never reach the browser. No secret has ever been committed to the code (we checked the full history on Dec 4).
- **Safe sign-in sessions:** sessions last 8 hours. After signing in, the app only sends people to its own pages, never to another website. Search engines are told not to list the site.
- **Fictional test data:** our test data uses made-up names. The base NMU copies has no test records.

**How we checked it:**
- **Automated tests:** 169 tests run on every change (`npm test`). They cover who may see and change what for each user type, the sign-in rules (unknown, inactive or duplicate emails are refused), and the Admin protections (an Admin cannot lock themselves or everyone else out).
- **A walk-through with every user type:** on Dec 5, 2026 a teammate signed in on the live site as an Admin, a Staff member and a Leadership member and went through every step of the [testing one-pager](testing.md). Each could do exactly what the permission table allows and was refused the rest. The bugs she found were fixed before handoff.
- **Sign-in refusals:** a Google account that is not on the user list lands on the login page and gets no data. A Netlify preview address cannot be used to sign in at all.
- **Deployment from nothing:** on Dec 7, 2026 another teammate deployed the app on her own new accounts by following only the README, and signed in successfully.
- **Secrets:** we searched the full Git history for tokens, keys and `.env` files (Dec 4) and found none.

**What NMU must do before staff use it:**
- [ ] Set up every account under NMU's own name (table above). Do not reuse any student's Google Cloud project, Netlify site or Airtable token.
- [ ] Create new secrets (Airtable token, `NEXTAUTH_SECRET`, Google client secret, calendar key) and put them only in Netlify.
- [ ] In Airtable, give the token access to the NMU base only, with read and write on records and nothing else.
- [ ] In Google Cloud, choose who can reach Google sign-in:
  - **Internal:** NMU Workspace accounts only. Safest, if every user has an NMU account.
  - **External, published:** any Google account can reach the sign-in page, and the app still refuses anyone not in Users.
- [ ] Check Admin → Users. Only current staff are Active, and only the Program Manager and Program Assistant are Admins.
- [ ] Turn on two-step verification for every account in the table above.
- [ ] Sign in once as an Admin, a Staff member and a Leadership member, and check that each sees and can change only what the [testing one-pager](testing.md) says.

**Known limits:**
- **No action log yet.** Changes to a task are written into its Notes, but changes to users and templates are not logged.
- **Data typed straight into Airtable takes a few minutes to show.** Up to 5 minutes for reference tables, 30 seconds for tasks.
- **Attachments are limited to 5 MB each.** Airtable download links expire after about 2 hours.
- **Reminder emails need domain-wide delegation.** Google keeps reminders per person, so the two email reminders reach people only once NMU's Google Workspace admin turns on domain-wide delegation for the calendar key. Until then, events appear on calendars without notifications ([Google Calendar setup](google-calendar-setup.md)).
- **Creating a project takes about 45 seconds** for the 141-step NonYMCA template, because Airtable accepts only a few writes per second. Keep the page open until it finishes. A much longer template could take longer still.
- **Keep Next.js up to date.** In December 2026, `npm audit` reported a moderate issue in the installed Next.js version. Whoever maintains the code should update Next.js now and then and run `npm audit`.

## The Airtable base

- **Share link to copy:** https://airtable.com/appWfaCUMdYtUzE9M/shr4b4TBmnPBRkiBl (open it, then **Copy base** into NMU's workspace).
- **What is in it:**
  - The NonYMCA template (141 steps) and an empty YMCA template.
  - The job titles.
  - One placeholder Admin to replace with the Program Manager.
- **What is not in it:** projects, tasks or people. Sites and Regions are created by the app as projects are added.
- **Automations:** none. Reminders come from Google Calendar, and they reach people only once NMU's Google Workspace admin turns on domain-wide delegation for the calendar key ([Google Calendar setup](google-calendar-setup.md)).
- **Templates:** NMU asked for YMCA, Swim Safely Series and LTS templates. Admins build them in the app on **Task templates**, for example by copying NonYMCA and removing steps. No developer is needed.
