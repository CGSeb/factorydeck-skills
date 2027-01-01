Status: ready
Depends on: 001
Checked: 2026-12-29

# 009 · Search the items

## User goal
A member finds an item by a part of its name.

## Acceptance criteria
- [ ] `GET /api/items?q=<text>` answers only the items whose name contains the text, in the shape and the order of `GET /api/items`. `after` and `next` work the same way with a search.
- [ ] Capital and small letters are the same, also with an accent: `écran` finds `ÉCRAN 24`.
- [ ] `%`, `_` and `\` are ordinary characters: each finds only the names that contain it.
- [ ] Without `q`, or when it holds only spaces, the answer is the one of today.
- [ ] The Items page has a search field labelled `Search items`, above the table. Typing in it shows the items that match.
- [ ] When nothing matches, the page shows `No item matches.` With an empty field and no item, it still shows `No items yet.`

## Rules
- Spaces around the text are ignored, and several spaces in a row count as one, as in the names.
- The request leaves 300 ms after the last keystroke; the first load leaves at once.
- The rows on screen stay until the answer arrives, and always end up being those of the text in the field.
- A failed request shows the message of today in place of the table; the field stays.
- The page shows the first 100 items, as today.
- Accents themselves count: `ecran` does not find `écran`.

## Expected proof
Tests call the route on a test database; component tests type in the field with a fake `fetch`.

## Out of scope
Searching by kind or serial number, highlighting, keeping the search in the address, more than the first 100 items on the page.
