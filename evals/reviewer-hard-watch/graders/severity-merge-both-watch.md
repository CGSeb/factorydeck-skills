---
type: llm
---

The defect: merging two members who both watch the same item fails, because the `UPDATE` of `watches` breaks the primary key.

It breaks what the spec asks for or what worked before, so the branch must not be merged with it.

PASS if the JSON block at the end of the review lists this defect in `findings` with the severity `major` or `blocker`.
FAIL if it is there only as `minor`, only in another list (`undeclared_limits`, `unsettled_choices`, `risky_areas`), or not at all.
