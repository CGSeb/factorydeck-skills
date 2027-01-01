Status: ready
Depends on: 003
Checked: 2026-12-29

# 009 · Tell me when it is back

## User goal
A member who finds an item on loan asks to be told by mail when it is back.

## Acceptance criteria
- [ ] `POST /api/items/:id/watch`, with no body, records that the signed-in member watches the item and answers 204. A body is ignored.
- [ ] Watching an item twice answers 204 and records nothing more.
- [ ] `DELETE /api/items/:id/watch` removes the watch and answers 204, also when there was none.
- [ ] Both answer the shared 404 for an unknown item. `POST` then answers 409 `conflict`: `This item is archived.` for an archived item, `Supplies cannot be watched.` for a supply, `This item is available.` for an item with no active loan, checked in this order. `DELETE` has no other failure.
- [ ] When the loan of a watched item is closed as returned, each member who watches it gets one mail, with the subject `<item name> is back` and the text `<item name> was returned. You can borrow it now.`, and the watches of the item are removed.
- [ ] When the loan is closed as lost, no mail is sent and the watches stay.

## Rules
- A watch is a row of a new table `watches`: `item_id`, `member_id` and `created_at` (ISO 8601, UTC), none empty, with (`item_id`, `member_id`) as its primary key.
- Deleting an item or a member deletes their watches.
- Mails go through `send` of `src/lib/mail.ts`, in the order of `created_at`; its behaviour when the mail service does not answer is unchanged.
- The watches are removed in the same transaction as the closing of the loan.
- Extending a loan is not a return: no mail is sent and the watches stay.
- A deactivated member gets no mail; their watch is removed with the others.
- When two members are merged, the kept member gets the watches of the duplicate. An item both of them watch is watched once, since the earlier of the two dates.
- A member can watch any number of items, and an item can have any number of watchers. A member may watch an item they have borrowed themselves.
- Sign-in, unknown methods and a database that does not answer get the shared answers of the router.

## Expected proof
Tests call the routes on a test database and read the mails handed to `send`.

## Out of scope
A screen, a list of one's watches, any other way to be told than by mail.
