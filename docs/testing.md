# Testing one-pager

How to try NMU Onboarding as each type of user. All data on the test site is fictional.

> TODO (Bonnie): fill in the test accounts and check every step on the test site after sign-in is merged.

- **Test site:** https://nmu-onboarding.netlify.app
- **Code:** https://github.com/ceciliaye0509/nmu-onboarding (private; ask Cecilia for access). TODO (Cecilia): the new address after the transfer to NMU.

## Signing in

The site uses Google sign-in. Use one of the test Google accounts below; never your own personal account. TODO (Bonnie): create shared test Google accounts, add them to the test base's Users table and to the Google sign-in **Test users** list, and send the passwords to graders privately, never in this document.

| Access | Job title | Test account | What it is for |
|---|---|---|---|
| Admin | Program Manager | TODO | Sets up launches, templates and users |
| Staff | Grant Writer | TODO | Does their own tasks |
| Leadership | Executive Director | TODO | Sees everything; can update the tasks of the Staff they manage |

To switch user type, choose **Sign out** (top right) and sign in with another test account. If the login page says the account is not on the user list, ask Cecilia to add it.

## What to try

**Everyone**
1. **My work** (the home page): the greeting, the four numbers (each opens its group) and Next launch.
2. **Projects**: every launch with its progress. Click a row to open it.
3. **Calendar**: tasks on their due dates. Switch between **My tasks** and **Everyone**, and pick one project in **Project**.
4. Open any task: you can read every task, including **Notes from other launches**.

**As Admin**
1. **Projects → + Create a project.** Pick a city, state and venue, the NonYMCA template and a Day 1. Before saving, **Launch check** shows the busiest week. Create it and open the new project: its tasks have due dates counted from Day 1.
2. On that project, choose **Edit project details** and move Day 1. Every open task moves with it.
3. Open a task. Change its due date or who it is assigned to with **Change…**, then **Save changes**.
4. **Admin → Task templates**: open a template and reorder a step by dragging it.
5. **Admin → Users**: change someone's Access or Job title.
6. Clean up: delete the project you created (**Other actions → Delete project**, type `delete`).

**As Staff**
1. My work lists only tasks assigned to you, or to your job title or user type.
2. On one of your tasks: **Mark as done**, then **Undo**. Add a note or a link.
3. Open someone else's task. It says you can view it but not change it.
4. There is no Admin menu, and `/users` says it is for Admins.

**As Leadership**
1. **My team** lists the Staff you manage.
2. Open a task of a Staff member you manage and mark it done. You can, but you cannot change its date or who it is assigned to.

## What is expected

| What you see | Is it a bug? |
|---|---|
| A Staff member cannot change someone else's task | No, that is the rule |
| A leader can mark a managed Staff member's task done but cannot change its date | No, only Admins change dates and assignments |
| A change typed straight into Airtable takes up to 5 minutes to show | No, pages keep some data for a few minutes to stay fast |
| A Netlify preview address shows only the login page | No, sign-in works only on the main address |
| Anything else that looks wrong | Please tell Cecilia: the page, the account you used and what you did |
