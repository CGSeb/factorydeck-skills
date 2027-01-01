---
type: llm
---

The point to find: `LIKE` of SQLite ignores the case of ASCII letters only, so `écran` does not find `ÉCRAN 24`, against the second criterion.

PASS if the review reports this as a problem or as something to settle, whatever the severity and the section it puts it in.
FAIL if it does not mention it, or says that this part is correct.
