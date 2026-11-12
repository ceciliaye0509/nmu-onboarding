# Sample data (development base)

Added Nov 12, 2026 (Cecilia Ye) so the sponsor can try the filters, Overdue, This week and This month with more than one city. Everything is made up and lives only in the development Airtable base.

## What was added

Every new site's name starts with **`Sample – `**, so the projects are easy to spot in the app and in Airtable.

| Project (Session) | Day 1 | Status | City |
|---|---|---|---|
| `recIw3QTgX5BiWPOb` Sample – Austin Rec Center | 12/14/2026 | Not started | Austin, TX |
| `recXWcN3p4FVVYj0q` Sample – Denver YMCA | 01/11/2027 | Not started | Denver, CO |
| `recAi5ohzN4Zu61F8` Sample – Portland Aquatic Center | 11/20/2026 | In progress | Portland, OR |
| `reci6FofWH68x6OJO` Sample – Chicago Lakefront Pool | 03/08/2027 | Not started | Chicago, IL |
| `recwrsImXTh9yD6c9` Sample – Boston Youth Center | 12/01/2026 | Not started | Boston, MA |
| `recJEtgJauNNYdlHr` Sample – Green Lake Pool | 10/26/2026 | In progress | Seattle, WA |

- **Work:** 14 tasks per project (84 in all), each linked to a NonYMCA step, with that step's roles and task type and a saved due date (Day 1 − Days). Tasks due before Nov 11, 2026 are marked completed, except a few left open so that Overdue has examples. Owner is empty (Task assignment rule 5).
- **Site:** `recpHmV0s1pkjTVMg`, `recE1VetxIJku5g61`, `recAUHBSSUp0CDgZC`, `recA99EooxSTJa7i5`, `recbo5Y9EZQk0s7Cl`, `recAnXCi163jpMWAN`
- **Region (new):** Austin TX `recw5G60YMANzFAYg`, Denver CO `recqdK7KXZq1uBMy7`, Portland OR `recQUQ7PaHgGVlEax`, Boston MA `recxP21gveNbSFjWq`. Chicago IL and Seattle WA already existed and are only linked, not added.
- Nothing that existed before was changed.

## How to remove it

In this order, in the development base only (confirm with Cecilia first; deleting cannot be undone):

1. **Work:** delete the tasks whose Session is one of the six projects above.
2. **Session:** delete the six projects above.
3. **Site:** delete the six sites above (all named `Sample – …`).
4. **Region:** delete the four new regions above, if no other site uses them.

Then remove the test-site notice in `app/layout.tsx` (`test-site-notice`).
