# NMU Onboarding: handoff to No More Under

For Catalina and whoever looks after the app at NMU. This document covers what the app needs to run, how much it costs, who can help, and what to check before staff start using it. Technical setup steps are in the [README](../README.md#deploy-from-nothing).

> TODO (Bonnie): write this in your own words for Catalina, and check every fact. TODO (Yurun): the Security section.

## What NMU will own

After handoff, NMU owns every account below. Nothing depends on a student's personal account.

| Service | What it does for the app | Who at NMU should own it | Secret it holds |
|---|---|---|---|
| **GitHub** | Keeps the app's code and its history | TODO: the person who looks after NMU's IT | None in the code |
| **Netlify** | Hosts the website and rebuilds it when the code changes | Same person | The Airtable token and Google keys, as environment variables |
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
| Netlify | Free | $0 | Each change to the live site uses some of the monthly build credits. Normal use is a few deploys a month. The free plan builds a private repository only for one linked Git contributor. TODO (Bonnie): check current limits on netlify.com/pricing. |
| Airtable | **Team plan needed** | About $20 per editor per month (billed yearly), $24 monthly. TODO (Bonnie): ask Airtable about the nonprofit discount. | The **Free plan is not enough**. It allows 1,000 records per base and 1,000 API calls per month; the app makes several calls on every page. The Team plan allows 50,000 records and 100,000 API calls a month. Only people who edit the base directly are billed; staff using the app do not need Airtable seats. TODO (Bonnie): confirm which plan NMU's workspace has today. |
| Google Cloud | Free | $0 | Google sign-in and the Calendar API cost nothing at NMU's size. |
| Google Workspace | NMU's existing account | No extra cost | |
| GitHub | Free | $0 | |
| AI tokens | None | $0 | The app does not use AI. If NMU later uses an AI coding tool to change the app, that tool has its own subscription. |

## Future support

- **Students who will answer questions:** TODO (team), with names, email addresses and until when. For example: "Cecilia Ye (email), until June 2027".
- **Showcase:** TODO (team), whether Team 5 will take part in the showcase. We must answer either way.
- **For changes after handoff**, the [README](../README.md) explains how the app is built, and [CLAUDE.md](../CLAUDE.md) holds every decision and the rules an AI coding assistant should follow.

## Security

TODO (Yurun): check each item against the app and add anything missing.

**What we did:**
- **Sign-in:** everyone signs in with Google, and the app asks Google only for name and email. A person gets in only if their verified email is on exactly one Active row in Users with an Access set. Nobody is added automatically.
- **Server-side permission checks:** every page and every save checks permissions on the server. For every save the app reads the Users table again first, so taking someone's access away works at once. The rules have automated tests.
- **Secrets stay on the server:** the Airtable token and Google keys live only in Netlify's environment variables and never reach the browser. No secret has ever been committed to the code (we checked the full history on Dec 4).
- **Safe sign-in sessions:** sessions last 8 hours. After signing in, the app only sends people to its own pages, never to another website. Search engines are told not to list the site.
- **Fictional test data:** our test data uses made-up names. The base NMU copies has no test records.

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
- **Next.js update:** `npm audit` reports a moderate issue in the installed Next.js version. TODO (Yurun): say whether updating fixes it.

## The Airtable base

- **Share link to copy:** TODO (Cecilia).
- **What is in it:**
  - The NonYMCA template (141 steps) and an empty YMCA template.
  - The job titles.
  - One placeholder Admin to replace with the Program Manager.
- **What is not in it:** projects, tasks or people. Sites and Regions are created by the app as projects are added.
- **Automations:** none. Reminders come from Google Calendar.
- **Templates:** NMU asked for YMCA, Swim Safely Series and LTS templates. Admins build them in the app on **Task templates**, for example by copying NonYMCA and removing steps. No developer is needed.
