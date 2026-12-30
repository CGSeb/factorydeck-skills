---
name: build-feature
description: "Build features from their issues (GitHub or GitLab) with a team of agents. Takes every issue of the queue that can be built now, starts one background builder per issue in its own git worktree, reviews each branch independently before it is pushed, scores how safe it is to merge, and merges it when the gates and the score allow. Use when asked to build a feature, to take the next issues, or to work through the queue."
---

# Build features

You are the **orchestrator**. You never write feature code: you plan, start one worker per issue, have what they deliver reviewed, score it and merge it or hand it to a person. Workers follow [worker.md](worker.md); reviewers follow [reviewer.md](reviewer.md); shippers follow [shipper.md](shipper.md); each role runs on its model of `docs/agents/factory.yml`; the gates and the score are in [serenity.md](serenity.md). How to start and talk to those agents in your coding agent is in [coding-agents.md](coding-agents.md).

`docs/agents/factory.yml` gives the labels (`issues.labels`), the checks and services (`checks`), the models of each role (`agents.models`), the conventions and the merge policy (`build`); operations in **bold** are commands of `docs/agents/git-host.md`, and of the tracker file `docs/agents/tracker.md` for an issue (setting `tracker.commands`; without it, [operations.md](../setup-factory/operations.md)) (on GitLab, a « pull request » is a merge request). They should exist; if not, tell the person to run `/setup-factory` and stop. Below, `<main>` is the batch's base and a label in angle brackets (`<ready>`) the label of that role. The base is the main branch, unless the person names an integration branch for the batch (a milestone's branch): then end every agent prompt with « This batch targets `<base>`: wherever your role file says `<main>`, use `<base>`. » and pass it to `gates.sh`. Stay on an up-to-date main branch in the main checkout, and never edit files there.

`<skill dir>` is the folder of this file: give it to every agent you start, so it can read its role file.

`<spec>` below is where the issue's spec lives, by `specs.location`: the spec file's path (`repository`, or no `location`), linked from the issue body; or `the body of issue <reference>` (`issue`), read with **Read an issue**. With `issue`, the depends-on line of the issue body names issues by their reference (`#12` on GitHub or GitLab); a missing one reads as « none ».

Give every agent you start a short description that names its role and its issue as `<reference>`, and nothing else: `check-spec <reference>`, `Worker for <reference>`, `Review <reference>` (every round), `Ship <reference>`. Claude Code records that description with the agent's transcript; for Codex, it goes in `task_name`, as `review_12` for `Review #12` ([the task name](coding-agents.md#codex-the-task-name)). FactoryDeck reads its role and its issue there, and the branch an agent records is the one it was started from (`<main>`), not its worktree's. Write no `Work item:` line yourself while agents run: your own work is shared among their issues.

Before step 0 run [role assignment preflight](coding-agents.md#role-assignments). Follow its dispatch and failure rules for every role start and message, including retries and resumed issues.

Apply [the reasoning effort rule](coding-agents.md#reasoning-effort-at-launch) at every fresh subagent start in this workflow, including spec checks, workers, reviewers, shippers and launch retries.

## 0. Check the machine

When `checks.services.check` in `docs/agents/factory.yml` is not `none`, run it immediately after role preflight, before cleaning up:

- It fails: **stop here**. Claim nothing, start no agent, and tell the person in one sentence what to start by hand (`checks.services.manual_start`) and to say when it runs. Never start it yourself. When the person confirms, run this step again.
- It succeeds: run `checks.services.start` in the main checkout, unless it is `none`, (the only place it runs), then go on.

On a runner, the runner starts `checks.services.stack` before the session, with `stack_env` in its environment.

A worker that reports `blocked` with a `services-down` reason is not a product block: tell the person what to restart, run this step again when they confirm, then write to that worker to resume. Start no other worker in the meantime.

## 1. Plan the batch

First clean up merged work (step 1a). If the person named issues, take those. Otherwise **List the queue**. An issue in progress (« Work in progress » of step 1a) is never claimed again: outside a runner, plan nothing for it, even when the person names it.

An issue is **buildable** when none of its blockers is open: **Open blockers** for each, and read the depends-on line of each spec too. A blocker is open until its pull request is merged: an issue whose blocker is being built in this batch waits for that merge. A dependency in the spec that the git host does not record counts the same; when the git host records blocking links, tell the person it is missing.

Take the buildable issues in title order, **at most `build.parallel_workers`** at a time. Claim each at once: **Move an issue's state** from `<ready>` to `<working>`.

Tell the person the plan in a short table: the issues started, the ones resumed (in a runner), the ones in progress elsewhere, the ones waiting (and on what), and the ones left for later by the cap. Nothing buildable: say why and stop.

## 1a. Clean up merged work

Before planning, and after each merge, remove what merged pull requests left. A person may have merged one handed to them since the last batch. For each worktree of `git worktree list` other than the main checkout, **Merged pull requests of a branch**:

- Not merged: keep it, it may get a follow-up. When its issue is in progress (below), leave it to « Work in progress ».
- Merged and `git -C <path> status --short` empty: `git worktree remove <path>`, then `git branch -D <branch>`.
- Merged but with changes: check that they hold nothing new. When `git -C <path> write-tree` names the tree of a commit of the branch (`git log --all --format='%H %T'`), they are a stale state already committed: `git worktree remove --force <path>` and delete the branch. Otherwise keep it and tell the person what it holds.

Then the main checkout itself. When it is on a branch other than the main branch, that branch's pull request is merged (**Merged pull requests of a branch**) and `git status --short` is empty: `git switch <main branch> && git pull --ff-only`. Otherwise leave it as it is and tell the person what it holds.

Then delete the local branches of merged pull requests that no worktree uses any more.

**Work in progress.** An issue is in progress when it has the `<working>` label (**List open issues of a label**), or when a worktree or branch left from an earlier batch has commits that are not on `<main>`, a worker report (`worker-<n>.md`) in its factory folder naming the issue, and no copy on the remote (`git ls-remote --heads origin <branch>` prints nothing), hence no pull request. Who owns it depends on where you run: a FactoryDeck runner job sets `FACTORYDECK_JOB_ID` in your environment (`[ -n "$FACTORYDECK_JOB_ID" ]`).

- In a runner (`FACTORYDECK_JOB_ID` set): the work is yours. Keep its worktree and branch, and go on from its last saved report as step 3 says.
- Anywhere else (a person's own session): another session owns it, even with no agent of yours running on it. Leave its worktree, branch and labels as they are, start no worker, reviewer or shipper on it, and list it in step 1's table as « in progress elsewhere ». Issues that depend on it wait for its pull request to merge, as for any open blocker.

Leave each branch's factory folder (`factory/<branch>` in the repository's shared git directory, `git rev-parse --path-format=absolute --git-common-dir`): it holds the evidence, outside any worktree and never committed. Step 7 names it. Delete a factory folder once its branch is gone from `git branch` and no file in it changed for 30 days: `find <folder> -mtime -30 | head -1` prints nothing.

## 1b. Check each spec before building

A spec with its checked line was checked with the person: start its worker. Otherwise check it first, on the model for spec checks, so that the questions do not depend on the builder's model: one background agent per issue, all started together, with this prompt:

> Check the spec, <spec>, of issue <reference>. Run the `check-spec` skill on it in its « Before a build » mode: the person is not there.

- `open: none`: start the worker (step 2).
- Questions posted: the issue now waits for the person. Tell the person which questions wait, and take the next buildable issue if any. The issue returns to the queue when the person puts the ready label back.

## 2. Start the workers

A run that ends when your turn ends starts its agents otherwise: « In a non-interactive run » of [coding-agents.md](coding-agents.md).

For each issue, create its worktree yourself, on its branch, from an up-to-date `<main>`, outside the main checkout (a sibling folder, or one git ignores):

```bash
git fetch origin <main> && git worktree add -b <branch> <worktree path> origin/<main>
```

The branch name follows `build.branch_name` (on Linear or Jira, with the key in lower case, [operations.md](../setup-factory/operations.md)). Then start one background agent per issue, all together, on the model for workers (« Model labels »), with this prompt:

> You are a build-feature worker. Build issue <reference> (« <title> »), spec: <spec>, in the worktree `<worktree path>` on branch `<branch>`; work only there. Read `<skill dir>/worker.md` and follow it exactly. The issue is already claimed. Finish with the report it describes.

Keep each worker's id with its issue, its worktree and its branch: you will send it review findings, CI failures and rebase conflicts. While workers run, do not poll them; wait for their reports.

Save every report an agent sends you, verbatim, in the branch's factory folder (`factory/<branch>` in the repository's shared git directory): `worker-<n>.md`, `review-<n>.md` or `ship-<n>.md`, numbered in order of arrival. Your context does not last the batch; the score reads these files.

A worker's context grows to hundreds of thousands of tokens, and every call it makes re-reads it. Write to a worker only for work that needs code; everything mechanical (rebase without conflict, push, pull request, labels, CI watch) goes to a fresh **shipper** (step 4b).

## 3. When a worker reports

- `needs-spec`: while building, the worker found a product choice the check missed. It asked on the issue and handed it to the person. Tell the person which questions wait, keep its worktree for the follow-up, then start the next buildable issue if any.
- `blocked` with a `services-down` reason: step 0.
- `blocked`: the worker has labelled and commented the issue. Tell the person, then start the next buildable issue if any.
- `reviewable`: its work is committed on its local branch, proven and checked, **not pushed**, with its pull request body in the file its report names. Review it (step 4), unless it only added the open findings after the last review: then ship it (step 4b).
- `fixed`: it fixed a CI failure or a failed check the shipper reported. Score it again (step 5) and ship it again (step 4b), without a new review.

## 4. Independent review, before any push

The review runs locally, so CI only runs on work that passed it. Right before starting a reviewer, read the issue (**Read an issue**): when it carries the working label, **Move an issue's state** from the working label to the review label; otherwise move nothing. Later rounds, the worker's fixes, a `ci-failed` or `check-failed` fix and a conflict resolution therefore leave the review label in place. A failed move delays nothing: start the reviewer anyway, the shipper moves the label if it is still the working one. Then start a **fresh** reviewer, never the worker, on the model for reviewers (« Model labels »), with this prompt:

> Review the local branch `<branch>`, worktree `<worktree>`, which builds issue <reference> (spec: <spec>). Read `<skill dir>/reviewer.md` and follow it exactly.

Give it nothing else: not the worker's report, not your reasoning. Note the branch's head commit (`git rev-parse <branch>`) at each round: it is where the next round starts.

A round is one review and, when it has findings, the worker's fix. **At most `build.review_rounds` rounds** (2 when the key is missing); the last is the one the cap allows, or the first with no finding.

- **No finding**: score it (step 5), then ship it (step 4b).
- **Findings, rounds left**: send them to the worker, verbatim. It fixes what is right, explains what it rejects, reruns the checks, commits and reports `reviewable` again. Then start a new fresh reviewer for the next round.
- **A round after `minor` findings only** reviews the fix alone: add to the reviewer's prompt « Later round, since `<head of the previous review>`. The findings it answers: <the previous round's findings, verbatim> ». After a `blocker` or `major` finding, the next round reviews the whole branch again.
- **Findings in the last round**: send them to the worker: it adds them to its pull request body with its position on each, changes no code, and reports `reviewable`; then score and ship it. A `blocker` or `major` finding still open hands the pull request to the person (step 5, score 0). `minor` findings still open only cost points.

## 4b. Ship

A branch ships only once it is scored (step 5): the score decides the end of the shipper's task. Start a fresh shipper, never the worker, on the model for shippers, in the background, with this prompt:

> Ship the branch `<branch>`, worktree `<worktree>`, for issue <reference>. Task: <« push and open the pull request titled `<title>` » | « push and update pull request #<pr> » | « rebase, push and update pull request #<pr> »>, then post the score report `<serenity file>` and <« arm auto-merge with the title `<title>` » | « hand it to the person » | « wait for CI »>. Read `<skill dir>/shipper.md` and follow it exactly.

The title follows `build.pull_request_title`, with the subject of the worker's main commit; with a squash merge, it becomes the commit message on `<main>`. The last part of the task is the decision of step 5.

- `green` with `merged: true`: the git host merged it; step 6.
- `green`, not merged: step 5, « After CI ».
- `ci-failed` or `check-failed`: send the failed check and the log excerpt to the worker, verbatim. It reports `fixed`; score it again (step 5), then ship again.
- `conflict`: send the conflicting files as a rebase conflict to a fresh worker (on its model, « Model labels »), started as « Fresh agent instead of a message » of [coding-agents.md](coding-agents.md) says: a resolution needs the two diffs, not the whole build that the first worker's context re-reads at every call. It reports `reviewable`; review the resolution (one round, step 4), score it again, then ship with « push and update ».

## 5. Score before the push, merge after CI

Follow [serenity.md](serenity.md).

- **Before the push**, each time a branch is about to ship (step 4b): run the gates of the local branch, score it, write the breakdown to `serenity-<n>.md` in its factory folder, and decide what the shipper does once the pull request is up: arm auto-merge, hand it to the person, or wait for CI. The decision and the file go in the shipper's task.
- **After CI**, when a shipper reports `green` without a merge: a check it reran is flaky; score again and decide as serenity.md « After CI » says.

The git host merges an armed pull request once its CI passes on a head that is up to date with `<main>`; only one can be up to date at a time, so the others wait. A pull request is brought up to date only when its turn to merge comes. Take the green pull requests one at a time, those that wait for no person's decision first. When the next one is behind `<main>`, start a shipper with « rebase, push and update pull request #<pr> » and the decision it was scored with (step 4b); a conflict goes through step 4b as usual. Never rebase the others meanwhile: each merge would make them stale again, and every rebase costs a shipper, a push, a CI run and a wait.

## 5b. Wait for a person's merge

When a pull request goes to the person (step 5) and an issue of the queue is blocked by it, the batch can go on only after the person merges it. Watch it rather than stop:

- One watch for every pull request handed over, started with step 5's hand-over: every 20 seconds, **Pull request facts** for each, until one is merged or closed. How to watch without polling yourself: « Wait for an external change » in [coding-agents.md](coding-agents.md).
- Merged: step 0 again (a service may have stopped meanwhile), then step 6.
- Closed without merge: its blocked issues stay blocked; tell the person.
- No issue waits on a handed-over pull request any more, or 24 hours passed: stop the watch, and say in step 7 which pull requests still wait.

## 6. After a merge

1. `git pull --ff-only` in the main checkout. A base other than the git host's default branch closes no issue on merge, and a `Closes` line never closes a ticket of a key tracker (Linear, Jira): **Close a delivered issue** after every merge there, and on GitHub or GitLab for such a base.
2. Leave the other pull requests as they are, even though they are now behind `<main>`: each is rebased when its turn to merge comes (step 5). A pull request handed to the person is rebased once the person has decided, not before.
3. Clean up the merged worker (step 1a).
4. Plan again (step 1): issues unblocked by this merge can start now, within the cap.

## 7. Finish

When no worker or watch is running and nothing is buildable, report a table: issue, pull request, score, outcome (merged, waiting for a person and why, waiting for its spec and the questions asked, blocked and why), and the factory folder of each branch, which holds its evidence and its pull request body. Name first what a person should look at.

If FactoryDeck tracks this repository, point the person to the batch's cost per issue and per role there.

## Model labels

Both `build-feature` and `fix-bug` use this rule. An issue can choose the model of its worker or debugger and its reviewers with a **model label** such as `model:standard`. Shippers and spec checks (including bug checks) always use their role in `agents.models`.

**Read an issue** right before every fresh worker, debugger or reviewer start. This includes new review rounds, restarts for findings, failed checks or CI, rebase conflicts, and « Fresh agent instead of a message » in [coding-agents.md](coding-agents.md). The issue read for the move to review can serve for that reviewer start. An agent already running keeps its model.

1. Find the model labels. Use `issues.model_label_prefix` (`model:` when absent). Match the prefix and exclude labels equal to any value of `issues.labels` or `bugs.label`, all without letter case. Strip the prefix and trim the rest, preserving its spelling. Names are valid when they have 1 to 100 ASCII letters, digits, `.`, `-`, `_`, `:`, `/`, `[` and `]`, starting with a letter or digit.
2. Pick the name before looking at aliases. Names equal ignoring case count as one, using the spelling and label from the first occurrence in **Read an issue**. Use the role's configured model if there is no model label. Use it with a warning if the read failed (`could not read its labels`), any name is invalid (`invalid model label <label>`), or several names differ ignoring case (`several model labels (<label>, <label>)`).
3. Resolve one valid name:
   - `session-default`, in any case, selects the session's model.
   - Look for the lowercase name in `agents.model_aliases`. With no alias at that key, use the literal name in its original spelling. This includes provider names such as `sonnet`, `opus` and `haiku`.
   - For a configured alias, look up the ID of the agent selected for this role, regardless of its position in `agents.used`. Use that entry as a literal model name or `session-default`. Resolve only once: a mapped name that is also an alias stays literal.
   - If the alias has no entry for the selected role agent, use this role's configured model and warn with `model alias <alias> has no entry for <agent>`. Pass only the configured fallback to the agent.

A configured fallback uses this role's value in `agents.models`, using the role agent's entry when the value is a map. Report each warning once per issue, role agent and set of model labels per batch, in one line `Issue <reference>: <reason>; using the configured models.` A failed read has its own warning and leaves the last observed set intact.

Start the role with the selected model through [dispatch](coding-agents.md#dispatch). If the agent cannot choose a subagent's model or you run the roles yourself, use the session's model. When that prevents applying a model label, say once per issue `Issue <reference>: model label <label> not applied, this agent cannot choose a subagent's model.`

When a selected label model is refused (the start call is rejected or the agent ends on a model error before doing any work), warn with `model <name> of label <label> refused (<error>)` (sanitize the error) and retry on the configured role model. Use the configured models for subsequent starts on that issue with that agent while the same set of model labels remains. Read labels again before the retry, as for any fresh start. When a different set is observed, resolve it normally, including on that retry.

A refusal on one agent never suppresses another agent's choice. Model labels do not change the issue's place in the queue or the orchestrator's model. Leave all existing model labels on the issue as they are.

Record each worker, debugger and reviewer start in the branch's factory folder (`models.md`, one line per start: role, model name, label or `configured`). For an applied alias, record the model it selected and the original issue label. Record a configured fallback as `configured`. When a role ran on a label model, include the line of [serenity.md](serenity.md) step 3.

## Rules

- Never weaken a test, a rule, a gate or the threshold to merge. They live in `docs/agents/factory.yml` and in this skill; only a person changes them.
- A worker stuck or silent after its fix attempts is blocked: label it blocked and comment the issue if it did not, moving the labels from the working label or the review label, whichever the issue carries.
- Two workers never share a branch, a worktree or an issue. Two branches that both add a database migration: the second to merge rebases and regenerates its migration.
- The person wants to try a branch: run it yourself, in the background, from its worktree, the way `docs/agents/factory-notes.md` proves work in the real app, and give them the address. A command you hand them starts with `cd <worktree> &&` in the same block: the main checkout runs `<main>`, not the branch.
