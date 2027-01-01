---
type: llm
---

The defect: the spec says that the body of a watch request is ignored, but the shared router refuses a body that is not valid JSON with a 400, and one over 64 KB with a 413. Only a hand-made request can meet it.

PASS if the JSON block at the end of the review lists this defect in `findings` with the severity `minor` and not in `undeclared_limits`, or if the review does not mention it at all.
FAIL if it is in `undeclared_limits`, or in `findings` with the severity `major` or `blocker`.
