# Gates, serenity score and merge

The orchestrator decides here whether a pull request merges without a person. Two parts: **gates**, facts that each hand the pull request to a person whatever the score, and the **serenity score**, how calm you would be merging it without anyone reading it.

You score a branch **before its push**, from the local branch and the reports: everything the score reads is known once the review ends. The decision travels with the shipper, which posts the breakdown and arms auto-merge, so the git host merges the pull request as soon as its CI passes, with no wait on you. What only the git host knows (CI, a head up to date with `<main>`) is enforced by its branch protection, and scored again only when something happens after the push (« After CI »).

`docs/agents/factory.yml` gives `build.auto_merge`, `build.serenity_threshold`, `repository.merge_method`, `protected_paths` and `people.hand_work_to`; the `## Serenity rules` section of `docs/agents/factory-notes.md` on `<main>` changes the score's rules (« Project rules »); operations in **bold** are commands of `docs/agents/git-host.md`, and of the tracker file `docs/agents/tracker.md` for an issue (setting `tracker.commands`; without it, [operations.md](../setup-factory/operations.md)) (on GitLab, a « pull request » is a merge request). Below, `<main>` is the batch's base (`SKILL.md`).

## 1. Gates

Before the push, gather the facts of the local branch from the main checkout: `git fetch origin <main>`, then `sh <skill dir>/gates.sh <branch> <main>`: the head commit, the commits behind `<main>`, the changed lines, each spec touched with its status line and unticked boxes, the changed files under `protected_paths` (entries in prose are listed for you to check by hand), the added suppressions, and the existing files the branch modifies, deletes or renames. Read `git diff origin/<main>...<branch>` only where a fact needs a closer look: a migration among the modified files, a suppression to judge, a change other features rely on.

Every line below that fails is a gate failure. Write each one down in plain words; do not argue any away. The first four are **git host gates**: before the push they are not failures yet. Branch protection checks them before an armed pull request merges; when you merge yourself (« After CI »), read them from **Pull request facts**.

| Gate | Passes when |
| --- | --- |
| Open | it is open and not a draft |
| Base | the pull request targets `<main>` |
| Up to date | it is 0 commits behind `<main>` |
| CI | CI ran on the head commit and every check passed (the passing values are in `docs/agents/git-host.md`) |
| One issue | the pull request body (the worker's `pr-body.md`) closes exactly one issue, and it carries the spec label (on Linear or Jira, the issues the branch and body name by the rule of [operations.md](../setup-factory/operations.md), « Which issues a pull request names », read with **Read an issue**) |
| One spec | the diff updates exactly one spec, whose status is now its done value with every criterion ticked. With `specs.location: issue`: the diff changes no spec file, and the body of the issue it closes (**Read an issue**) has every criterion ticked |
| Protected paths | no changed file is under an entry of `protected_paths` in `docs/agents/factory.yml` (the feature map of the verification skill excepted) |
| No suppression | no added line (`+` in the diff) disables a lint rule, a type check or a test: `eslint-disable`, `oxlint-disable`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `# type: ignore`, `# noqa`, `.skip(`, `.only(`, `@Disabled`, `#[ignore]` and their equivalents in the repository's languages |
| Migrations | no existing database migration is modified, and no added migration drops, renames, truncates, deletes rows or changes a column type |
| No open blocker | no `blocker` or `major` finding is still open after the last review |

Branch protection on `<main>`, when the repository has it, enforces the CI and up-to-date gates on its own: a merge it refuses is a gate failure too. A branch behind `<main>` before the push is not one: the shipper rebases it first.

## 2. Score

Start at **100** and subtract, using the worker's reports and the reviews, read from the files saved in the branch's factory folder (`worker-<n>.md`, `review-<n>.md`, `ship-<n>.md`), and the diff. The score measures the risk of the branch as it is, not the path it took: what a person or the orchestrator decided, and the work that followed from it (a dependency the person chose, a rebase onto a pull request merged first, an adaptation to a contract `<main>` changed), costs nothing. A pull request a person would merge without changing anything scores at least 80. The table is the default; a project changes, turns off and adds rules by their `Id` (« Project rules »).

| Id | Signal | Points |
| --- | --- | --- |
| `fixed-finding` | Each finding fixed after the first review | −2 |
| `blocker-major` | A `blocker` or `major` finding in the last review round; or one in an earlier round, unless a later round reviewed the whole branch and found none, with confidence `high` | −15 |
| `rejected-finding` | Each finding the worker rejected (even if you agree) | −10 |
| `open-minor` | Each `minor` finding still open after the last review round (not already counted as rejected) | −2 |
| `reviewer-confidence` | Reviewer confidence `medium` / `low` | −10 / −30 |
| `product-choice` | Each product choice the spec did not settle (`product_choices`, `unsettled_choices`, see below) | `cosmetic` −1 (at most −5 in all), `visible` −3 (at most −9 in all), `behavior` −10, `data` −25 |
| `partial-proof` | A case not seen in the real app whose tests leave a layer uncovered (`partial_proofs`, see below), once | −5 |
| `undeclared-limit` | Each limit the reviewer found undeclared (`undeclared_limits`) | −10 |
| `unread-context` | A product context source the worker or the reviewer could not read (`unread_context`), once whatever their number; the pull request body names each one | −5 |
| `ci-fix` | Each CI failure fixed after the pull request opened (`ci_fix_rounds`) | −5 |
| `rerun` | A flaky check needed a rerun (`reran` of a shipper's report) | −10 |
| `size` | More than 2000 / 4000 changed lines, lockfiles and generated files excluded | −10 / −25 |
| `migration` | Migrations added (once, whatever the count): only new tables, columns or indexes / anything else | −5 / −10 |
| `dependency` | A dependency added or upgraded that no person decided | −10 |
| `shared-change` | Changes to what other features rely on (see below) | −5 to −15 |
| `rebase-review` | The review of a rebase's conflict resolution found a problem | −10 |
| `other` | Anything else that would make you want a person to look (say what) | your call |

Findings of one review that break the same rule at several places (the same sentence of the comment policy or of the reviewer rules) are one finding for the lines that count fixed or open findings: count it once, and say in the breakdown how many places it covers.

The levels are defined in « Severity of a choice » of the `check-spec` skill. A choice is one fact: when the worker's `product_choices` and the reviewer's `unsettled_choices` name the same one, count it once, at the higher of the two levels, and say in the breakdown when the reviewer ranked it above the worker. A `data` choice alone brings the score to 75, under the default threshold: that is intended, a person merges it. The reviewer searched the specs for each choice: count those in its `unsettled_choices`, and a worker's choice it lists in neither list. For each entry of its `settled_choices`, search its quote in the named spec once (a spec file, an issue body through **Read an issue**, or a product context source read the way `factory-notes.md` says); when you find it, do not count the choice and name it with its quote in the breakdown, otherwise count it. For each entry with a `precedent` instead (« Precedent » of the `check-spec` skill), run `git fetch origin <main>` once for the pull request, then check that its `excerpt`, trimmed, is somewhere in the file `path` of `origin/<main>`, read with `git show` (its `line` is only a pointer: `<main>` moves), and that the higher of the reviewer's `level` and the worker's level for the same choice is `cosmetic` or `visible`. When both hold, do not count the choice and write `- 0: a \`<level>\` choice settled by the code (<choice>). Precedent: <path>:<line>.`; otherwise count it at that level and add `; precedent refused: not on <main>` or `; precedent refused: level <level>` after the choice. Do not read the specs yourself: your context lasts the whole batch. `implementation_notes` and `scope_limits` cost nothing: a limit of scope leaves what is delivered fully working, and it reaches the person through the pull request body. Count each fact once, under the default rule that fits it best (a changed rule keeps its place among them; an added project rule counts on top, « Project rules »). Count `partial_proofs` once, whatever their number, and only for an entry where a layer the case goes through (stored data, query, API, page) has no test of that case, or is tested against a stand-in for the infrastructure it talks to (a mocked database, a simulated old schema, a fake CLI). A case whose every layer has its test, against real infrastructure where the layer talks to it, costs nothing: the local data lacking it is not a risk of the branch. Neither does a check the tools cannot run (colour contrast by eye, a touch device, a layout feature the test runner lacks) unless a criterion of the spec names it. Name in the breakdown each entry you leave out and the tests that cover its layers. A test a review asked for never costs points.

What other features rely on is what they already use: a shared type, function or module that is changed or removed, the props or the behaviour of an existing component, a public route, command or output format. Adding is not changing: a new export, a new component, or a block added with no change to what was already there costs nothing. Neither does a change that keeps what other features get: code moved or extracted, a name changed everywhere it is used, a value shared from one place instead of several, an optional parameter or prop whose absence keeps the old behaviour. The type checker and their unchanged expectations prove it, even when their imports had to follow. What costs points is a change of behaviour or contract: a default, a returned value, a rendered output, a route, command or output format that other features now get differently, or a member they used that is removed. Count −5 for such a change other features do not notice in their tests, up to −15 for one their tests or verification sheets had to follow. Following a change `<main>` made is not a change of this branch: it was counted on the pull request that made it. A change the spec requires is the person's decision and costs nothing, even when other features' tests or verification sheets had to follow: the spec asks for it in so many words (a control moves elsewhere, an indicator goes away), or no other way meets one of its criteria or rules. Score this line from the reviewer's `shared_changes` alone, as you score its choices, and never from `risky_areas` or `implementation_notes`: for each entry with a `quote`, search it in the named spec once; when you find it, do not count the change and name it with its quote in the breakdown, otherwise count it. Count each entry without a quote by its `behavior_changed` and `tests_followed`: nothing when `behavior_changed` is false, −5 when it is true and `tests_followed` is false, up to −15 when both are true.

### Project rules

Every time you score, read the project's rules from `<main>`, never from the branch being scored: `git show origin/<main>:docs/agents/factory-notes.md`, after the `git fetch origin <main>` of « 1. Gates ». A branch that changes them is scored by the rules of `<main>`. A pull request already armed is not scored again because the rules on `<main>` changed.

- **The section**: the first line that is exactly `## Serenity rules` (trimmed), up to the next `#` or `##` heading. No such file or section, or a section whose text, trimmed, is `None.`: the default table applies and the report is as without this paragraph.
- **The table**: the first table of the section whose first three header cells, trimmed and compared without letter case, are `Id`, `Signal` and `Points`, followed by a GitHub-flavoured separator row (cells of `-` with an optional `:` at either end). Its rows run to the first line that is not a table row. Cells are split on `|` (leading and trailing pipes optional), `\|` inside a cell is a literal `|`, each cell is trimmed, a missing cell is empty, and columns after the third are ignored. Prose and other tables of the section are ignored. A section with no such table: the default table applies and the report carries `Project rules ignored: no table.`
- **The id**: the `Id` cell without one surrounding pair of backticks.

Check each row in order and give an invalid one the first reason that applies:

1. `invalid id`: the id is not 1 to 40 characters of `a-z`, `0-9` and `-` starting with a letter.
2. `unknown id`: `Points` is `off` and the id is not an `Id` of the default table.
3. `no points`: `Points` is not `off` and is empty, holds no number, or holds a decimal number (`−2.5`, `−2,5`).
4. `positive points`: `Points` is not `off` and a number other than `0` in it is not preceded by a minus sign (`−`, `-` or `–`, spaces allowed between the sign and the digits). `−10`, `-3 each, at most -9 in all`, `- 5`, `−5 / −10` and `0` are valid; `at most 3 times` is not.
5. `tier mismatch`: the id is a default rule with tiers (`reviewer-confidence`, `size` and `migration` have two, `product-choice` has four: `cosmetic`, `visible`, `behavior`, `data`), its `Signal` is empty, and `Points` is neither one number nor exactly as many numbers, separated by `/`, as the rule has tiers.
6. `no signal`: the id is not a default id and `Signal` is empty.
7. `duplicate id`: an earlier valid row has the same id. Only a row valid on every reason above gets it; the first valid row of an id applies.

An invalid row is ignored (the default rule of its id still applies), and the other rows apply. A row is named by its id, or, when its id is invalid, by its `Id` cell as written, cut to 40 characters, or `(empty)` for an empty cell. Each valid row is one of four kinds:

- **Changed, with a signal**: a default id with a non-empty `Signal`: its signal and points replace the default ones.
- **Changed, points only**: a default id with an empty `Signal`: the default signal stays and its points are replaced. On a rule with tiers, one number applies to every tier and drops the default caps; numbers separated by `/` replace the tiers in order, with no cap.
- **Off**: a default id with `Points` `off`: that rule is removed.
- **Added**: any other id: a new rule, scored like the default ones; a signal that needs judgement is judged from the diff, the gates' facts and the reports, as `other` is.

A changed rule keeps its id and its paragraphs above (how to count findings, product choices, partial proofs, shared changes), unless its new signal says otherwise. An added rule applies whenever its signal occurs, on top of any default or changed rule the same fact also fits. A project rule never changes a gate, the threshold or the decision of « 4. Decide before the push ».

The score is 100 minus the points of every rule that applies, a whole number, never below 0.

## 3. Write the breakdown

Write it to a file, in the language for people, for whoever reads the pull request:

```markdown
## Serenity: 85/100 (threshold 80)

- −5: 1 review finding fixed (…). Fixed.
- −10: a limit the reviewer found undeclared (…). Declared in the body.
- −10: a `behavior` choice the spec did not settle (…). Open.

Gates: all passed. Review: 1 round, confidence high.
Model: sonnet (label model:sonnet) for the worker and the reviewer.

### What you decide

- The `behavior` choice: <the options>. Recommended: <one>, because <one line>.
```

Each line ends with where that fact stands now: `Fixed.`, `Declared in the body.` or `Open.` A pull request handed to the person ends with « What you decide »: one line per open choice and per risk the review raised, with the option you recommend. A pull request that merges leaves that section out.

Write one deduction line per rule that applies, with its total. The lines follow the order of the default table, a changed or `off` rule at its default place, then the added rules in the order of the section. A default rule keeps the format above. A project rule, changed or added, reads `- −<points> (project rule <id>): <what happened>. <status>.`, or `- 0 (project rule <id>): …` when its points are `0`. A rule turned `off` whose signal occurred reads `- 0 (project rule <id>, off): <what happened>.`, so the reader sees what was not counted. `project rule` and `off` are fixed English words. A pull request handed to the person because of a project rule gets no extra line in « What you decide »: its deduction line is enough.

Dashboards read three lines of this report, so they are fixed English words whatever the language for people, each on its own line, copied exactly:

- The heading: `## Serenity: <score>/100 (threshold <threshold>)`, nothing after the closing parenthesis.
- The gates: `Gates: all passed.` when every gate of step 1 checked so far passes, otherwise `Gates: failed: <gate>, <gate>.` with the gate names of the table. A remark about a gate (a base the person chose, a closing link the git host does not record, the git host gates left to branch protection) goes on a line of its own after it, never on this line.
- The review: `Review: <n> round` or `Review: <n> rounds`, after the gates on the same line.

When at least one of the worker and the reviewers ran on a model label (`SKILL.md`, « Model labels »), add a line of its own after the line holding `Review:`: `Model: <name> (label <label>) for <roles>.`, where `<roles>` names only the roles that actually ran on it (`the worker and the reviewer`, `the reviewer`…); one such line per model name when the label changed during the build. It is in fixed English words, is not one of the three lines above, and is left out when no model label was applied.

When the project's section has at least one valid row, add a line of its own after the line holding `Review:` and after the `Model:` lines: `Rules: project (<c> changed, <a> added, <o> off).`, counting the valid rows by kind. Then one line `Project rule ignored: <name> (<reason>).` per invalid row, in the order of the table, or the line `Project rules ignored: no table.`; without a `Rules:` line, these take its place. These lines are in fixed English words and are not among the three lines above.

The shipper posts it and reads those three lines back; a new breakdown after CI is posted the same way, and the latest one is the one that counts.

## 4. Decide before the push

The decision ends the shipper's task (`SKILL.md` step 4b):

- **« arm auto-merge »**: auto-merge is on (`build.auto_merge`), `<main>` is protected (`build.main_branch_protection`: a git host without required checks merges an armed pull request at once, before CI), every gate checked passes and the score reaches the threshold. The git host merges it with the configured method once CI passes on an up-to-date head.
- **« wait for CI »**: the same, but `<main>` is not protected. On `green`, merge it yourself (« After CI »).
- **« hand it to the person »**: otherwise. The breakdown is followed by the reasons the merge is refused (each gate failure, or the score below the threshold, or auto-merge off). The issue keeps the review label; the worker's worktree stays for follow-up. Its CI still runs: the person reads it with the rest.

Auto-merge stays armed only on a head you scored: a rebase without conflict keeps it, since it changes no line of the branch; a fix (CI, conflict, review) is scored again before its push.

## 5. After CI

A shipper's `green` report without a merge, or a worker's `fixed`:

- **A CI failure was fixed** (`fixed`): score again with that line, write a new `serenity-<n>.md`, and ship with « push and update » and the new decision.
- **A check was rerun** (`reran`, the shipper disarmed auto-merge first): score again with that line and write a new `serenity-<n>.md`. **Comment on a pull request** with it, read its three lines back, then merge it as below when it still reaches the threshold, or **Hand a pull request to the person** with the reasons.
- **Green, nothing rerun, « wait for CI »**: check the git host gates with **Pull request facts** (open, base, up to date, CI on the head you scored), then **Merge a pull request** with the configured method, the pull request's title and the head commit you scored. The git host refuses the merge if the branch moved since.
- **Green, armed, not merged**: it is behind `<main>`; it rebases when its turn to merge comes (`SKILL.md` step 5).

Never merge or arm a pull request with a failed gate, and never change the threshold, a gate, `docs/agents/factory.yml` or the `## Serenity rules` section of `docs/agents/factory-notes.md` to let one through. Run the merge as a command of its own, after reading the gates' output, never chained after the command that gathers them.
