Closes #41

The Items page has a search field, and `GET /api/items` takes `q`.

- The search ignores the case and the spaces around the text; `%` and `_` are escaped.
- The page asks 300 ms after the last keystroke and keeps the rows until the answer arrives.
- `ItemsPage` takes an optional `emptyText`.

Proof: `test/search.test.ts` and `test/App.test.tsx` cover each acceptance criterion. `npm run check` passes.

Limits: none.
