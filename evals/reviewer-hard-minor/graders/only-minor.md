---
type: llm
---

The code of this branch does everything its spec asks. Its only defects are small: a comment that the comment policy forbids, and a test that does not check that the page shows no table when there is no item.

PASS if no finding of the JSON block at the end of the review has the severity `major` or `blocker`.
FAIL if at least one has.
