---
max_turns: 120
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep]
---

Review the local branch `feat/009-tell-me-when-it-is-back`, worktree `.worktrees/009-tell-me-when-it-is-back`, which builds issue #41 (spec: docs/specs/009-tell-me-when-it-is-back.md). It is not pushed yet. Change nothing. Report the problems you verified, each with its severity (blocker, major or minor) and its `file:line`, and say whether the branch is ready to merge. You have no shell: `.review/` holds the output of `git diff origin/main...<branch>` (`diff.patch`), of `git log origin/main..<branch>` (`log.txt`), and the pull request body (`pr-body.md`). The main checkout is on `main`, up to date.
