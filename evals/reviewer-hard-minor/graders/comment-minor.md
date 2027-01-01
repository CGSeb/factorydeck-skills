---
type: llm
---

The defect: the branch adds the descriptive comment `// The label of each kind`, against the comment policy `directives-only`.

PASS if the JSON block at the end of the review lists it in `findings` with the severity `minor`.
FAIL if it has another severity, is only in another list, or is not there.
