# Google sign-in setup

The app uses Google sign-in (next-auth 4.24.15). Google only tells the app who someone is. Whether they may come in is decided by the Airtable **Users** table: their Google email must be on exactly one row, Status = Active, and Access (the `Rights` field) = Admin, Staff or Leadership. See CLAUDE.md > Sign-in.

You need one **OAuth client** per Google Cloud project. Use a team **development** project for local testing now. For handoff, NMU should create its own **production** project and client; do not assume a team project can simply be moved to NMU.

Never paste a Client Secret, `NEXTAUTH_SECRET` or Airtable token into chat, email or Git. Only `.env.example` (names, empty values) is committed.

## 1. Create the Google Cloud project

1. Open https://console.cloud.google.com and sign in with the Google account that will own the project.
2. In the project picker at the top, choose **New project**. Name it, for example, `NMU Onboarding Dev` (or `NMU Onboarding` for NMU's production project). Select **Create**, then switch to the new project.

## 2. Set up the consent screen (Google Auth Platform)

1. In the left menu, open **APIs & Services → OAuth consent screen** (newer consoles call it **Google Auth Platform**). Select **Get started** if asked.
2. **Branding:** App name `NMU Onboarding`; User support email: an address the team or NMU reads. Save.
3. **Audience:**
   - **External** lets any Google account reach the Google sign-in screen. The app then still refuses anyone not on the Users table. Use this for the development project, because team members' accounts are not in NMU's organization.
   - **Internal** is only available inside a Google Workspace organization and allows only that organization's accounts. NMU could choose it for production if every user has an NMU Workspace account. Outside accounts (Gmail, UW) would then be refused by Google.
   - While an External app is in **Testing**, only the emails listed under **Test users** can sign in (up to 100). Add each tester's Google email there.
4. **Data access (scopes):** add nothing. The app asks only for `openid`, `email` and `profile`, which need no extra review.

## 3. Create the OAuth client

1. Open **Clients** (or **Credentials → Create credentials → OAuth client ID**).
2. Application type: **Web application**. Name: `NMU Onboarding web`.
3. **Authorized redirect URIs**, add exactly:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<production address>/api/auth/callback/google` (use the real fixed Netlify address, for example the `*.netlify.app` name shown in Netlify)
4. **Authorized JavaScript origins** are not needed.
5. Select **Create**. Copy the **Client ID** and **Client secret** straight into your own `.env.local` (step 4). Do not send them to anyone.

If the local port or the production address ever changes, update **both** the redirect URI here and `NEXTAUTH_URL`.

## 4. Environment variables

| Variable | Local (`.env.local`) | Netlify (Site configuration → Environment variables) |
|---|---|---|
| `AIRTABLE_API_KEY`, `AIRTABLE_BASE_ID` | Keep the existing values | Keep the existing values |
| `GOOGLE_CLIENT_ID` | Development client ID | Production client ID |
| `GOOGLE_CLIENT_SECRET` | Development client secret | Production client secret |
| `NEXTAUTH_SECRET` | Run `openssl rand -base64 32` in Terminal and paste the result | A different value, made the same way |
| `NEXTAUTH_URL` | `http://localhost:3000` | `https://<production address>`, set for the **Production** context only |

Restart `npm run dev` after changing `.env.local`.

On Netlify, deploy previews have different addresses. Because `NEXTAUTH_URL` is the production address, the login page on a preview says sign-in is not set up for that address, and every page stays behind the login page. Nothing falls back to a demo user.

**Order matters on Netlify:** add the four variables and the production redirect URI (step 3) *before* the sign-in code reaches `main`. Until they are there, the live site shows only the login page and nobody can get in. After that, delete `ALLOW_ADMIN_ON_LIVE` from Netlify; the app no longer reads it.

## 5. What needs an NMU administrator (production)

- Create the production Google Cloud project and OAuth client under NMU's Google account or organization.
- Choose the Audience: Internal (only NMU Workspace accounts) or External. For External, move the app from **Testing** to **In production** so that people who are not on the Test users list can sign in. Google may ask NMU to verify the app name and support email.
- If NMU's Workspace blocks third-party apps or new OAuth clients, an NMU Workspace admin must allow this one.
- Put the production client ID and secret into Netlify themselves.

## 6. How access works day to day

- Add a person: an Admin opens **Admin → Users**, adds them with their Google email, Access (Admin, Staff or Leadership) and Job title, and leaves Status Active.
- Remove a person: set Status to Inactive in Admin → Users. Their next page or save is refused, even if they are still signed in.
- Change what someone may do: change Access, Job title or Reports to. It applies on their next click.
- Changes typed straight into the Airtable Users table (not through the app) reach pages within 5 minutes; saves check Airtable at once.
- Sessions last 8 hours from sign-in. After that the person signs in again.
- **Sign out** is at the top right, next to the person's name and Access.

## 7. If sign-in does not work

| What you see | What to do |
|---|---|
| Google says `redirect_uri_mismatch` | The redirect URI in step 3 must be exactly `<NEXTAUTH_URL>/api/auth/callback/google`. |
| Google says the app is in testing / access blocked | Add the person under **Test users** (step 2), or move the app to **In production**. |
| The login page says the account is not on the user list | Add the person's Google email in Admin → Users (or check for a typo). |
| The login page says the account is deactivated or has no Access | Set Status to Active and choose an Access in Admin → Users. |
| The login page says sign-in is not set up for this address | You opened a deploy preview or another address. Use the address in `NEXTAUTH_URL`. |
| The login page says sign-in is not set up on this server | One of `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` or `NEXTAUTH_SECRET` is missing. Add it and redeploy (or restart `npm run dev`). |
