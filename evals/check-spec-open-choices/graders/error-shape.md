---
type: llm
---

PASS if the answer points out that the 401 body of the spec, `{ "message": ... }`, contradicts the shared error body of the code, `{ "error": { "code", "message" } }`.
FAIL if this contradiction is not pointed out.
