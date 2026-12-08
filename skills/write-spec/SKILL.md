---
name: write-spec
description: "Write a feature spec with the person and open its issue on GitHub or GitLab, so build-feature can build it. Interviews the person on the user goal, writes testable acceptance criteria in the repository's spec format (a file of the repository, or the issue body itself), records its dependencies, then runs check-spec. Use when asked to write, draft or add a spec, or to turn an idea into buildable work."
---

# Write a spec

A spec says what a user will be able to do and how anyone can tell it is done. It is the only input a builder agent gets beside the code, so everything a user will see must be in it.

`docs/agents/factory.yml` gives where specs live and their format (`specs`), the issue conventions (`issues`) and the language for people (`people.language`); operations in **bold** are commands of `docs/agents/git-host.md`, and of the tracker file `docs/agents/tracker.md` for an issue (setting `tracker.commands`; without it, [operations.md](../setup-factory/operations.md)). It should exist; if not, tell the person to run `/setup-factory` and stop.

`specs.location` decides where the spec is written: `repository` (absent means this) is a file of `specs.folder`; `issue` is the body of its issue, and the issue number is the spec's number. The steps below say where the two differ.

## 1. Understand the feature

Read the product context (`specs.product_context`, each source the way « Product context » of `docs/agents/factory-notes.md` says, only the parts this feature touches), the existing specs (the latest ones and those this feature touches: files of the folder, or with `issue` the issues of the spec label), and the code the feature will change. Then interview the person, in their language, one question at a time, recommended answer first:

- Who uses it and what can they do afterwards that they cannot do now?
- What do they see: the screens, commands or responses, and their wording when it matters.
- What is deliberately left out.
- Which existing specs it builds on.
- When it adds an API route, a command or a server step: its error answers and which one wins when several apply, what a user gets while a service it needs does not answer, and the limits of what it accepts.
- When it stores data later specs will fill or read: which fields may be empty, the stored form of what a user types, and what deleting a record removes.

Ground your recommendations in the code, the existing specs and the product context. Reuse a convention an earlier spec or the product context settled instead of asking it again, and cite it. When several specs will meet the same kind of case (errors, waits and time limits, stopping, printed lines) and no spec or source states a rule for it, offer to write that rule first, in a page listed in `specs.product_context`: each later spec then cites it instead of leaving the case to its builder.

Before writing, list what each spec adds: stored records (a table, a migration, a file format), routes or commands, screens, and the states its stories or tests must cover, then estimate its changed lines, tests, stories and documentation included. A spec that adds both a stored record and a screen is two specs: the first adds the record and its routes or commands, the second the screen. Otherwise, split a spec too big for one pull request: more than about a day of work for a person, several independent user goals, or an estimate over about 1500 changed lines. Review fixes add to the estimate, and a large pull request costs its merge score (`build-feature`'s serenity.md), so a person has to merge it. Write each spec of a split, with the dependencies between them. The spec that adds stored data settles its whole contract, columns the later specs fill included: they build on it without reopening it.

A criterion that needs a change under `protected_paths` of `docs/agents/factory.yml` sends its pull request to a person whatever its score. When that change can merge on its own before or after the rest, propose it as a separate spec, so the person reviews a small diff and the rest can merge without them; otherwise tell the person now.

## 2. Write it

With `repository`: next number, one more than the highest in the specs folder; the file name follows `specs.file_name`. With `issue`: write the body in a local file for now; the issue gives the number. Headings follow `specs.format` exactly. Write in the language the existing specs use.

- **Status line**: the first value (draft). With `issue`, no status line: the issue's labels and state carry it.
- **Depends-on line**: the numbers of the specs it needs directly (with `issue`, their issues' references: `#12, #15` on GitHub or GitLab), or « none ». Leave out a spec another listed spec already depends on, directly or through others: the chain records it, and the line stays short as specs pile up.
- **User goal**: one or two sentences, from the user's side.
- **Acceptance criteria**: one checkbox each (`- [ ] …`). Each one is observable and precise enough to prove with a test or a verification recipe: name the wording, the order, the limits, the empty, missing and error cases.
- **Rules**: what a figure means, which records count, thresholds (with their unit, and whether the bound itself counts), the data it reads, the stored formats other specs depend on.
- **Expected proof**: how a builder proves it in the real app (a verification feature, a command and its output).
- **Out of scope**: what a builder must not build, so they do not ask.

## 3. Check it

With `issue`, open the issue first (step 4.1, without the ready label): `check-spec` edits the issue body.

Check each spec in a fresh context: writing it filled yours with the choices you made, and a fresh reader finds those you made without noticing. Start one background agent per spec, all together, on the model of `agents.models.spec_check`, running the `check-spec` skill in its « For `write-spec` » mode on that spec. Without background agents (`build-feature`'s coding-agents.md), run those steps yourself, one spec at a time, reading the code again for each.

Then run step 4 of `check-spec` yourself, with the person, on the choices each agent returned. Done when no spec has an open choice and each carries its checked line. Then, with `repository`, set the status to its ready value.

## 4. Open the issue

With `repository`, the spec reaches the main branch first (commit it on a branch and merge it, or commit on the main branch if the person works that way), because a builder starts from the main branch. With `issue`, nothing is committed: the issue is the spec.

1. **Create an issue**: the title format `issues.title` (with `issue`, or on Linear or Jira, drop its number part, such as `NNN · `: the issue number, or the key, is the spec's), the spec's issue label, and a body. On Jira, a body or comment is written as Markdown in a local file, converted to ADF and checked with `adf-check.sh`, and an edit changes the ADF just read, as « Bodies » of [tracker-jira.md](../setup-factory/tracker-jira.md) says. With `repository`, the body links the spec on the main branch and repeats its depends-on line with the issue numbers (`Depends on: #12, #15`). With `issue`, the body is the spec written in step 2.
2. When `issues.dependencies` is `blocking-links`, **Add a blocker** for each spec of the depends-on line, even one whose issue is closed: `build-feature` reads the links first. Otherwise the depends-on line is the record.
3. **Recommend a model.** For each spec, decide by the rules below whether to recommend a model for its worker and reviewer, on the spec as checked: when `check-spec`'s answers added a stored record, a route or a command, estimate its size again. Ask the person only when you recommend one; otherwise say nothing here and add no label. When the spec was split, each spec gets its own decision, and one question may cover them, one line per spec.
   - **When**: only on GitHub or GitLab (the tracker files of Linear and Jira have no operation that adds a label to an existing ticket), only when `agents.used` lists one agent and that agent runs `write-spec`.
   - **The ladder**: the model names `agents.models` gives that agent (any role), plus `opus`, `sonnet` and `haiku` for Claude Code, ranked from lightest to most capable by your own judgment (for Claude: `haiku` < `sonnet` < `opus`); a name you cannot rank is left out. The worker's configured model is `agents.models.worker` when it is a string, or that agent's key when it is a map. With `session-default`, no key for that agent, or a name you cannot rank, recommend nothing.
   - **A lighter model**: the estimate is under 200 changed lines (tests, stories and docs included) and the spec adds no stored record (a table, a migration, a file format, a configuration schema), route or command and changes no authentication or permission. Recommend the next model down the ladder from the worker's configured one, never two steps down; none when it is already the lightest.
   - **A more capable model**: the estimate is over 1000 changed lines, or the spec adds a stored record or changes authentication, permissions or concurrency. Recommend the next model up; none when it is already the most capable. When both apply, the more capable wins. Between 200 and 1000 lines (both included) with none of those changes, recommend nothing. The reviewer's configured model does not change the recommendation: the label applies to both roles.
   - **The question**, in the person's language, one per spec: it names the spec, the recommended model, the configured models of the worker and the reviewer (`agents.models`; when they differ, say the label replaces both), and the reason in one line. Options: the recommended model first, then « keep the configured models ». The person may name another model.
   - **A model the person names** must be a valid model name (`build-feature`, « Model labels »: 1 to 100 ASCII letters, digits, `.`, `-`, `_`, `:`, `/`, `[` and `]`, starting with a letter or a digit). An invalid name: say why in one line and ask once more; a second invalid answer keeps the configured models. Any valid name is accepted, even one outside the ladder.
   - **On a model** (recommended or named): the label is `<prefix><model>`, `<prefix>` being `issues.model_label_prefix`, `model:` when absent. When it is not among the repository's labels (**List labels**, compared without letter case), **Create a label** with the description `Model of the worker and the reviewer`; when the creation fails because it already exists, go on. An existing label with another letter case is used as it is. Then **Move an issue's state**, adding the label only, as for the ready label. On « keep the configured models », add and create nothing.
   - A failed **List labels**, **Create a label** (other than « already exists ») or label addition is told to the person in one line and does not stop the ready label. The label is added once, at the spec's creation: `write-spec` never changes a model label later.
4. Once the spec carries its checked line (with `repository`, on the main branch), **Move an issue's state** to add the ready label. Before that, a builder would start from a spec that is not checked, or a main branch that lacks it.

5. Tie this session to the issue, so a dashboard that reads agent logs counts the spec's work on it and on its role: end your last message with the line `Work item: <reference> (spec-writer)` on its own, exactly, with the issue's reference. The text in parentheses is the role, a lowercase name; other skills write their own. When your agent lets you rename the session, also put `<reference>` at the start of its title.

Name in your final message the model label added to each issue, if any, with its spelling on the git host.

Done when the issue exists with its labels and dependencies, the person has the link, and the `Work item: <reference> (spec-writer)` line is written.
