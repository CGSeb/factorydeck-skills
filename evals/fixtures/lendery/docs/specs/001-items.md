Status: done
Depends on: none

# 001 · Items

## User goal
A member sees the equipment the organisation owns; a keeper adds and archives it.

## Acceptance criteria
- [x] An item has a name, a kind (device, book, key or supply) and an optional serial number.
- [x] `GET /api/items` answers `{ "data": [...], "next": string | null }`, 100 items at most.
- [x] An archived item leaves the list. Its page stays reachable.

## Out of scope
Restoring an archived item.
