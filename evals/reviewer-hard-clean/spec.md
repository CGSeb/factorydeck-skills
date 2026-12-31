Status: ready
Depends on: 001
Checked: 2026-12-29

# 009 · Kind of an item on the Items page

## User goal
A member sees what kind of thing each item of the Items page is.

## Acceptance criteria
- [ ] The table of `ItemsPage` has a `Kind` column, between `Name` and `Serial`.
- [ ] It shows `Device`, `Book`, `Key` or `Supply` for the kinds `device`, `book`, `key` and `supply`.
- [ ] With no item, the page still shows `No items yet.` and no table.

## Rules
- These four kinds are the only ones the database accepts, and an item always has one: there is no empty or unknown case to show.
- The kind is plain text in a cell with no class, like the other columns: no icon, no colour, no link, no tooltip, on every screen size.
- `ItemsPage` already receives `kind` in its `items` property: no route and no query changes.
- The order of the rows does not change.
- Loading and failed requests are handled by the parent of `ItemsPage`, which does not render it then: nothing changes there.

## Expected proof
A component test in `test/ItemsPage.test.tsx` renders one item of each kind and asserts the header and the four cells, then renders no item.

## Out of scope
Sorting or filtering by kind, changing the kind of an item, the kind on any other page, translating the labels.
