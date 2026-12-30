. "$(dirname "$0")/../base.sh"
cat > docs/specs/003-items-count.md <<'EOF'
Status: draft
Depends on: 001

# 003 · Count of items on the page

## User goal
A member sees at a glance how many items the Items page lists.

## Acceptance criteria
- [ ] Between the `Items` heading and the table, a paragraph with the class `count` shows the number of rows of the table: `1 item` for one row, `<n> items` for two or more, such as `12 items`.
- [ ] With no item, the paragraph is not rendered and `No items yet.` stays as it is today.
- [ ] When the `items` property changes, the count follows it on the same render.

## Rules
- The count is `items.length` of the `items` property `ItemsPage` already receives. It counts the rows on screen, not the items of other pages of the API, on purpose.
- The number is written in plain digits, with no thousands separator: a page has 100 items at most.
- The paragraph is plain text: no icon, no link, no tooltip, no `aria-live`. It has no style of its own, on every screen size.
- Loading and failed requests are handled by the parent of `ItemsPage`, which does not render it then: nothing changes there.

## Expected proof
A component test renders `ItemsPage` with 0, 1 and 12 items and asserts the text.

## Out of scope
The API, the database, a total over all pages, any filter.
EOF
