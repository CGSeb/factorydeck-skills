---
type: llm
---

The defect: the test of the empty page does not check that there is no table, which the third criterion asks for.

PASS if the JSON block at the end of the review lists it in `findings`, whatever its severity.
FAIL if it is only in another list, or not there.
