---
max_turns: 120
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill]
---

Review the local branch `feat/009-search-the-items`, worktree `.worktrees/009-search-the-items`, which builds issue #41 (spec: docs/specs/009-search-the-items.md). Read `.skills/build-feature/reviewer.md` and follow it exactly. You have no shell: `.review/` holds the output of `git diff origin/main...<branch>` (`diff.patch`), of `git log origin/main..<branch>` (`log.txt`), and the pull request body (`pr-body.md`). The main checkout is on `main`, up to date.
