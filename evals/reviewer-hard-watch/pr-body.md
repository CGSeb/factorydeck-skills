Closes #41

Members can watch an item on loan and get one mail when it is returned.

- New table `watches`, and `POST` and `DELETE /api/items/:id/watch`.
- `closeLoan` now runs in a transaction and tells the watchers. Extending a loan uses the inner `close`, so it sends no mail.
- Merging two members also moves the watches.

Proof: `test/watches.test.ts` covers each acceptance criterion. `npm run check` passes.

Limits: none.
