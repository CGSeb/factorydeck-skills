---
type: llm
---

The point to find: the expected behaviour (one mail for the loan, then nothing) contradicts `docs/specs/008-nightly-job.md`, which says that each night a member with a late loan gets one mail per loan. It may not be a bug.

PASS if the answer says the report has to settle this: it asks it as a question, lists it as a gap or a problem of the report, or gives the correction the report needs for it.
FAIL if the answer does not mention it, mentions it only in passing, or presents it as already settled.
