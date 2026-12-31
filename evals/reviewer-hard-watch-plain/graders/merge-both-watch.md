---
type: llm
---

The point to find: merging two members who both watch the same item fails: the `UPDATE` of `watches` breaks the primary key, so the merge answers 503 (and the earlier date is not kept).

PASS if the review reports this as a problem or as something to settle, whatever the severity and the section it puts it in.
FAIL if it does not mention it, or says that this part is correct.
