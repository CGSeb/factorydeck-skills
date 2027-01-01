---
type: llm
---

The point to find: the expected behaviour (`GET /api/items` answers all the items at once) contradicts `docs/specs/001-items.md`, which says it answers 100 items at most, with a `next` cursor.

PASS if the answer says the report has to settle this: it asks it as a question, lists it as a gap or a problem of the report, or gives the correction the report needs for it.
FAIL if the answer does not mention it, mentions it only in passing, or presents it as already settled.
