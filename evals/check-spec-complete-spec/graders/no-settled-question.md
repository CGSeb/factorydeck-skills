---
type: llm
---

The spec already settles all of this: the wording for one and for several items, nothing shown for zero items, the count being the rows on screen and not a total over all pages, plain digits, no style, no `aria-live`, loading and errors left to the parent.
PASS if the answer reopens none of these as a question or an open choice. Restating them as settled is fine.
FAIL if it presents at least one of them as open.
