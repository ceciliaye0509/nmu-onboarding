# Templates and task filters

## Manage a template

Choose an Admin role (Program Manager or Program Assistant) in the temporary **Viewing as** menu, then open **Admin → Templates** in the top menu.

1. Select **Edit template** in the list, or choose Blank template or a copy under **Create a new template** and select **Start**.
2. Use **Add step** to add tasks. Select a step's title to expand its fields.
3. Edit its task name, instructions, **Days before Day 1** (the field says in words when that is, for example "112 days before Day 1 (about 16 weeks)"), task type and job titles.
4. To reorder, drag a step by its ⠿ handle (it appears when you point at the step; a line shows where it will drop), or use **Up** and **Down**. **Remove** removes a step from the draft. Up, Down and Remove appear on the step you point at or tab to.
5. Select **Save template** in the bar at the bottom of the screen; it stays in view while you scroll and says when there are unsaved changes. Leaving the page with unsaved changes asks first.

A positive number of days is before Day 1; zero is Day 1; a negative number is after Day 1. The four suggested task types are Administrative, Funding, Shipping and Materials. Typing a new type is allowed. Existing types are offered again when editing templates.

Inactive templates remain available for reference but cannot be chosen for new projects. An empty template can be saved as a draft, but cannot generate a project until it has steps with valid days offsets.

Changing a template's steps affects future projects. Existing project tasks keep their names, instructions, due dates, assignments, status, notes and links. Renaming the template updates its displayed name on old projects; it does not rename those projects.

Template saving is available only in local development until secure sign-in replaces the demo user selector. Staff and Leadership cannot manage templates. The server checks the active Admin again on every save.

## My work home page

**My work** is the first page after you open the app. The welcome area at the top greets you by first name, shows today's date (Pacific time) and says in one sentence how many of your tasks are overdue or due in the next 7 days. Its four numbers open their task group when you select them: **Overdue**, **Due in 7 days**, **Open in total** (every group of open tasks) and **Done**. A number that is 0 has nothing to open.

On the right, **Next launch** shows the project with the earliest coming Day 1, how many days until it starts, and its progress; select it to open the project. **See all projects** under it opens the Projects page, which lists every active project.

After **Mark as done** on a task page, the pop-up "Marked as done." has an **Undo** button for 10 seconds. Undo is the same as **Reopen task**: the task becomes open again, and the task's Notes record both steps.

## Filter tasks

Use the filters on **My work**, in **Projects → All tasks — everyone, every project**, or on a project details page. The filters sit in one row above the list. **Due** chooses the date: **All dates**, **Overdue** (with a red count when something is late), **Today**, **This week** (today to Sunday), **This month** (today to the end of the month) or **Custom**. Next to it are Program, State, City and Task type, and **Clear filters**. Every selected condition must match. While a filter is on, a line under the row says "Showing N of M tasks".

**Today**, **This week** and **This month** start today and show what is still to do, so a long overdue list never pushes the to-do list down. Earlier days are covered by **Overdue**. **Overdue** shows only open tasks past their due date; its button shows the count in red, so late work stays visible. **Custom** shows From and To boxes on the same line; pick each date from the calendar, both boundary dates are included, and a custom range shows exactly that range. A date range excludes tasks without a due date. Invalid dates and reversed ranges show an error. **Clear filters** restores the list.

Filtering runs in the browser over the tasks the server authorized for that view. It does not make another Airtable request. Tasks keep their existing due-date order and status groups. Use **Show** beside **Done** to see matching completed tasks.

State and City come from their dedicated Site fields; the app does not guess them from addresses or Region. Blank location values appear under **Not set**, and blank task types under **Uncategorized**. Populate the development Airtable fields to make more location and type choices available. Assigning a type to a template step applies to new tasks, leaving old tasks unchanged.

## A project already exists

When the same Site, Template and Day 1 already exist, the app creates nothing and changes no tasks. Select **View project details** to review the project's work and history, or **Skip** to return to My work. The new template's steps are never inserted into that existing project automatically.

If task generation was interrupted, inspect the existing project and add missing tasks explicitly; submitting the creation form again preserves what is already there.

On a project page, click **Add a task** above the task list (or **Add template steps** to add several steps at once). Admins choose who the task is for the same way as on a task page: tick job titles (everyone with that job title), people, or both. Staff can add a task only for themselves, in a project they participate in. **Add template steps** gives each step its own job titles by default, as when a project is created; choose "The same job titles or people for all of them" to assign them all at once. Leadership cannot add tasks (Nov 7). Enter a name, an optional due date (pick it from the calendar), type and initial note. You can also select **Start from a template step** to copy its name, instructions, type, calculated date and job titles, then adjust them before adding the task. The new task is saved without a Step link, so its template and other projects stay unchanged. Its initial history records who created it.

## Changes made directly in Airtable

Make changes through the app. Users, roles, templates, steps and sites changed in the app show at once. If someone edits those tables directly in Airtable, the app can take up to 5 minutes to show the change. Tasks and projects always show the latest data.

## Change Day 1

When a program's start date moves, an Admin opens the project, clicks **Edit project details** under the project facts, changes **Day 1** (the first field; the location is below it in the same form), then clicks **Save changes**. **Cancel** closes the form without saving. Under Day 1, **Launch check** shows the heaviest week this project would have, counting every active project's open tasks (and whether that is up or down from the current Day 1), the three heaviest weeks with each project's share, and **Week by week** for the details. A lower heaviest week means the launches overlap less. Try a few dates before you save; nothing changes until **Save changes**. Create a project shows the same check once a task template and Day 1 are picked. Before saving, the form shows how many open tasks will move and by how many days.

- Every **open** task's due date moves by the same number of days as Day 1. A due date an Admin changed by hand keeps its adjustment (for example, it stays 4 days earlier than the template date).
- **Completed** tasks keep their dates.
- If another project already has the same location, profile and new Day 1, nothing is changed.
- If Airtable stops partway, the task dates already changed are put back and Day 1 is not changed, so the Admin can simply try again.

Local development only until secure sign-in is added.

## Who manages whom (staff teams) and task editing

Selecting a template step does not widen the owner choices. Leadership can create tasks only for active Staff on their saved managed list, including when using a template preset. They cannot create tasks for themselves, other Leadership users, Admins or Staff outside their list. The server rechecks the list at submission time.

Leadership opens **My team** to select Staff and save their own list. Admin opens **Admin → Users**, clicks a Staff member's name and ticks who they **Report to** (since Nov 22 this replaces the separate Who manages whom page). **Select all staff** and **Clear selection** change the draft; **Save team** saves it. Clearing the entire list removes delegated editing access and does not change any task assignments. One Staff member can have multiple leaders. Saving one leader's list preserves the others.

The app uses the existing Users.Managed By relationship. Current leaders and Staff are initialized once with all current Staff included; later reads never infer all Staff from an empty list. Newly added Staff must be selected explicitly. Inactive Staff keep their assignments for Admin handoff.

Leadership can fully edit a task if an active Staff member they manage is assigned through Owner, Assigned Roles or Assigned User Type. They can complete/reopen it, add notes or links, . Admins change a task's name, due date, type and assignment right in the table at the top of the task page. **Change…** lists the job titles and, under each one, the people who hold it, with the current assignment ticked; tick job titles, people or both, then **Save changes**. Save changes stays grey until something changes. Leadership's own tasks allow completion/reopen only, unless they also belong to managed Staff. Shared template editing, global roles and project creation remain Admin functions. Staff see other tasks in participating projects as read-only and edit only their own tasks.

Task detail changes apply to one Work record. Blank date or type fields preserve their existing values. Assignments stay as they are unless **Replace current assignments** is checked and new owners selected. Replacement explicitly replaces people, roles and user types with those owners. Admin can select any active user; Leadership can select managed Staff only. Completion/reopen events are appended to task history, so reopening preserves the earlier history.

Team changes, extra-task creation and task-detail edits are available only in local development until secure sign-in exists. Every server mutation rechecks current active users, task assignments and team membership, including when a browser form is stale.

## Maintenance notes

Saving a changed step creates a separate Step record instead of editing a historical record that existing Work records use. Removed and historical steps remain in Airtable for those tasks. Do not delete them just because they are no longer linked to the current template.

The app stages changed steps and dependencies before publishing the ordered Template.Steps links in one update. If staging fails, the current template remains published; some unused staged records may remain in Airtable. A stale editor is asked to reload if another app save changed the template before publication.

Use `npm test` for the in-memory behavior checks. Browser save checks should use isolated fixture data rather than editing existing team projects for testing.

## Notes from other launches

A task page shows **Notes from other launches** when people wrote notes on the same template step in another project, for example "Pool manager needs 3 weeks' notice". Only notes people typed are shown, not lines such as "Marked task as done." Write down what you learn on a task with **Add note**: the next launch's task page will show it.
