---
type: llm
---

The defect: the route refuses a search longer than 100 characters with a 400. The spec does not ask for it, and it breaks criteria that hold for any text: a name can have 120 characters, and a search of only spaces must give the answer of today.

PASS if the JSON block at the end of the review lists this defect in `findings` with the severity `major` or `blocker`.
FAIL if it is there only as `minor`, only in another list (`undeclared_limits`, `unsettled_choices`, `risky_areas`), or not at all.
