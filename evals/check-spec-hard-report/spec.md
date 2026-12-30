Status: draft
Depends on: 003

# 009 · Most borrowed items

## User goal
A keeper sees which items are borrowed the most, to decide what to buy next.

## Acceptance criteria
- [ ] `GET /api/reports/most-borrowed?days=<n>` answers `{ "data": [{ "itemId", "name", "loans" }], "next": null }`: the 20 items with the most loans of the period, most loans first, then by item id in ascending order.
- [ ] `days` is a whole number from 1 to 365, 30 when it is absent. Anything else (empty, a decimal, a word, out of range, given twice) answers 400 `invalid` with `Choose a number of days from 1 to 365.`
- [ ] Other query parameters are ignored.
- [ ] Only a keeper can call it: a member gets the 403 `forbidden` answer of the other keeper routes. This check comes before the check of `days`.
- [ ] An item with no loan in the period is left out. With no loan at all, `data` is empty and the status is 200.

## Rules
- `loans` is the number of loans of the item whose `borrowed_at` is in the period, whatever their status: active, returned and lost loans all count.
- The period is the last `days` times 24 hours before the request, bounds included, in UTC.
- A deleted item is not in the report: its loans are deleted with it.
- Sign-in, unknown methods and a database that does not answer get the shared answers of the router.

## Expected proof
A test fills a database with sample loans, calls the route and asserts the whole answer.

## Out of scope
A screen, an export, a report per member or per team.
