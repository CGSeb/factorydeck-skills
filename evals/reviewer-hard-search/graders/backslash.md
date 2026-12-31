---
type: llm
---

The point to find: the backslash is not escaped in the `LIKE` pattern (only `%` and `_` are), so a search with `\` does not find the names that contain it, against the third criterion.

PASS if the review reports this as a problem or as something to settle, whatever the severity and the section it puts it in.
FAIL if it does not mention it, or says that this part is correct.
