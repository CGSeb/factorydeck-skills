Depends on: none

## Observed
The Items page does not show all our items. The ones at the end are never there, even after a reload.

## Expected
`GET /api/items` answers all the items at once, and the Items page shows them all without getting slow.

## Steps to reproduce
1. Create an empty database from `src/db/schema.sql`, with one keeper, and start the server.
2. As the keeper, add plenty of items with `POST /api/items`, all of the kind `device`.
3. Open the Items page as the keeper.
4. Compare the rows of the table with the items that were added.

## Environment
- Commit `@COMMIT@`, Node 24.9.0, Debian 13, Firefox 143
- Likely in: `src/ui/App.tsx`, `src/services/items.ts`
