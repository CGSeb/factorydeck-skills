# Configuration

Nothing about your project is hard-coded. `docs/agents/factory.yml` holds every setting in plain YAML, validated by [a JSON Schema](../skills/setup-factory/factory.schema.json): edit it by hand, or from [FactoryDeck](https://github.com/CGSeb/factorydeck) once it connects your repositories. The skills read your spec headings, your labels, your check command, your models and your language from it. What needs more than a value goes in `docs/agents/factory-notes.md`, one section each: notes on the checks, the commit convention, main branch protection, the rules for the reviewer and the project's [serenity rules](#serenity-rules). `docs/agents/git-host.md` holds the exact `gh` or `glab` command for each operation the skills name, so a CLI that changes a flag is fixed in one place. Keep an existing spec format; `setup-factory` maps it instead of replacing it.

The optional `project.name` is the name tools such as FactoryDeck show for the project; without it, they use the name of the repository's root folder. The skills do not read it.

The optional `dashboard.url` names the [FactoryDeck](https://github.com/CGSeb/factorydeck) instance this project's sessions are sent to by the `factorydeck` CLI ([its commands](https://github.com/CGSeb/factorydeck/blob/main/docs/product/cli.md)); without it, the CLI sends nothing for this project. It is an `http://` or `https://` address without user name or password, of which the CLI uses only the origin: `https://Deck.example.com/team/` means `https://deck.example.com`. It is committed with the repository, so a developer who clones a configured project has nothing to set in it: only the CLI is set up on each machine. `setup-factory` asks for it and offers that setup; no other skill reads it.

```yaml
dashboard:
  url: "https://deck.example.com"
```

The optional test stack, `checks.services.stack`, names a Compose file of the repository, by its path from the root, that a FactoryDeck runner starts before each job ([how](https://github.com/CGSeb/factorydeck/blob/main/docs/runner.md)); `none` or absent, it starts nothing. `checks.services.stack_env`, allowed only with a stack, lists the variables the runner sets for the job: in a value, `${<service>:<container port>}` becomes `127.0.0.1:<host port>` of that published port. The values are committed, so they hold only the stack's test credentials. `setup-factory` proposes both and checks them; the skills never start the stack.

```yaml
checks:
  services:
    stack: compose.test.yaml
    stack_env:
      DATABASE_URL: 'postgresql://app:app@${db:5432}/app'
```

## Issue tracker

The optional `tracker` section says where the issues live, apart from the git host that holds the code:

```yaml
tracker:
  kind: github # github | gitlab; equal to repository.git_host when absent
  commands: docs/agents/tracker.md
```

With `kind: linear`, the code stays on your git host and the tickets live in a Linear team:

```yaml
tracker:
  kind: linear
  commands: docs/agents/tracker.md
  team: ENG
  project: "Mobile app"      # optional
  label: "Agents"            # optional
  done: "Done"               # optional
  hand_work_to: "@me"        # optional
```

- `team` (required): the team key, upper case (`ENG`).
- `project` (optional): a Linear project name; only its tickets are read, and new tickets go in it.
- `label` (optional): a Linear issue label name; only tickets with it are read, and new tickets get it.
- `done` (optional): the status a delivered ticket moves to; without it, the team's first completed status (its `completed` status with the lowest position).
- `hand_work_to` (optional): who tickets are handed to, an e-mail or `"@me"` for the user of `LINEAR_API_KEY`; `people.hand_work_to` stays the git host login for pull requests. Without it, tickets are left unassigned.

With Linear, `issues.labels.ready`, `working`, `needs_spec`, `review` and `blocked` are **status names** of the team (`/setup-factory` proposes dedicated ones: « Ready for agent », « Agent working », « Agent review », « Needs spec », « Blocked »), while `issues.labels.spec` and `bugs.label` stay Linear labels. Tickets are named by their key (`ENG-123`), branches use it in lower case (`feat/eng-123-name`) and pull request bodies carry `Closes ENG-123`. `LINEAR_API_KEY` is read from your shell environment only; `curl` is required.

With `kind: jira` (Jira Cloud only), the code stays on your git host and the tickets live in a Jira project:

```yaml
tracker:
  kind: jira
  commands: docs/agents/tracker.md
  site: https://acme.atlassian.net
  team: ABC
  issue_type: Task        # optional, Task when absent
  label: agents           # optional, a Jira label without spaces (1 to 80 characters)
  done: Done              # optional
  hand_work_to: "@me"     # optional
```

- `site` (required): `https://<name>.atlassian.net`, lower case; `/setup-factory` accepts `acme`, `acme.atlassian.net` or the full address and writes the full one.
- `team` (required): the Jira project key, upper case, 2 to 10 characters (`ABC`); `project` is refused.
- `issue_type`, `label`, `done`, `hand_work_to`: as above (`done` is a status name; without it, the first status of the `done` category a transition leads to).

With Jira, `issues.labels.ready`, `working`, `needs_spec`, `review` and `blocked` are status names of the project, which a Jira workflow admin must add (Jira's API cannot create statuses, and each must be reachable from any status); `issues.labels.spec` and `bugs.label` stay Jira labels. Tickets are named `ABC-123`, a ticket's description holds the spec as Atlassian Document Format (the criteria are Jira checkboxes that agents tick), and `JIRA_EMAIL` and `JIRA_API_TOKEN` are read from your shell environment only. `curl` 7.76 or later and `awk` are required.

When the project is on FactoryDeck, `tracker.team`, `tracker.project` and `tracker.label` must agree with the project's tracker there: FactoryDeck refuses a mismatch.

`commands` is the file, a path from the repository root, that holds the exact command of each issue operation (**Read an issue**, **Move an issue's state**, …), like `repository.git_host_commands` for pull requests and CI. `/setup-factory` writes it from the tracker template of your git host; `kind` may differ from `repository.git_host` in the schema, but setup offers only the git host for now.

A project set up before this section keeps working: without a `tracker` section, or without the file it names, the skills read the issue operations from the `## Issues` section of `docs/agents/git-host.md`. [operations.md](../skills/setup-factory/operations.md) states the rule. Re-run `/setup-factory` to move them.

## Coding agents by role

Which agent should build, review and ship? In both build-feature and fix-bug, `worker` builds the feature or debugs the bug. The agent you invoke orchestrates interactive work. On a runner the first ID in `agents.used` at queue time orchestrates, even if you reorder the list later. It keeps the checks, issue claim, score and merge decisions.

```yaml
agents:
  used: [claude-code, codex]
  instructions_file: AGENTS.md
  skills_folder: .agents/skills/
  by_role:
    worker: codex
    reviewer: claude-code
    shipper: claude-code
  models:
    spec_check: session-default
    worker:
      codex: gpt-5.4
    reviewer: opus
    shipper: haiku
  model_aliases:
    standard:
      codex: gpt-5.4
      claude-code: sonnet
```

Here Codex builds with gpt-5.4 and Claude Code reviews with opus and ships with haiku. With `model:standard`, the reviewer switches to sonnet. The builder keeps gpt-5.4 and shipping stays on haiku.

Omit any role to inherit the orchestrator. Omit the whole mapping or use `{}` to keep the existing workflow with any agent. With overrides, the first ID, orchestrator and assignments must be `codex` or `claude-code`. Include every assigned ID in `used`. A missing model map entry or `session-default` leaves the choice to the target session.

For interactive use, sign in locally to the CLIs you need. For queued work, upgrade the skills, instance and runner together to releases supporting [FactoryDeck #807](https://github.com/CGSeb/factorydeck/issues/807) before enabling overrides. For both logins configure `OPENAI_API_KEY` and either `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY` in the same runner's private environment. Restart it with both agents enabled. The runner supplies `FACTORYDECK_ROLE_AGENTS` for the job. A missing assignment stops the batch before claim.

## Model labels

An issue can run its worker (or debugger) and its reviewers on another model than `agents.models`, with a label such as `model:sonnet`. The prefix is the optional `issues.model_label_prefix` (`model:` when absent; GitLab scoped labels such as `model::sonnet` need `model_label_prefix: "model::"`, and GitLab then keeps one label per scope). `/setup-factory` does not ask for it.

- A **model label** is a label of the issue that starts with the prefix, ignoring letter case, and is not one of `issues.labels` or `bugs.label`. The **model name** is the rest of the label, trimmed (`model:sonnet` gives `sonnet`); `session-default` means the session's model.
- It changes only the worker or debugger and the reviewers, each time one starts. The shipper and the spec check always use `agents.models`.
- Without a configured alias, the name is passed as written and must be one the agent accepts. An agent that cannot choose a subagent's model keeps the session's model.
- With several different model labels, an invalid one, a refused model or an unreadable issue, builds and fixes use `agents.models`, tell you in one line, and carry on. They leave existing model labels alone.
- `write-spec` may recommend a model when it writes a spec, and `report-bug` when it opens a bug (one agent in `agents.used`, a configured worker model it can rank, GitHub or GitLab): once you agree, the skill creates the label and adds it to the issue. Neither changes a model label later.
- The score report adds a line `Model: <name> (label <label>) for <roles>.` when a model label was applied.

Set optional `agents.model_aliases` to use the same label across coding agents. For example, `model:standard` selects `sonnet` for a Claude Code role and `gpt-6.2-sol` for a Codex role. Use the literal model IDs that your agents accept. The IDs below are illustrative.

```yaml
agents:
  model_aliases:
    light:
      claude-code: haiku
      codex: gpt-6-luna
    standard:
      claude-code: sonnet
      codex: gpt-6.2-sol
    advanced:
      claude-code: opus
      codex: gpt-6.3-astra
```

Alias keys and mapped names use the [model name syntax](../skills/build-feature/SKILL.md#model-labels). Keys must be lowercase, and `session-default` is reserved as a value. Each alias maps at least one coding agent ID to a literal model name or `session-default`. Builds and fixes look up the agent running each role, even when it is listed second in `agents.used`. When an alias omits that agent, they warn once per issue, agent and label set in the batch and use the configured model of each role. Alias lookup runs once. Names such as `haiku`, `sonnet` and `opus` keep their literal meaning unless you explicitly define them as aliases.

### Rolling out aliases

1. Pause automatic builds and fixes.
2. Deploy the updated skills and the project's `agents.model_aliases` map.
3. Migrate existing issue labels separately. With the example above, replace `model:haiku` with `model:light`, `model:sonnet` with `model:standard` and `model:opus` with `model:advanced`. Use your configured prefix if it differs.
4. Verify that queued issues have no conflicting or obsolete model labels, then resume automatic builds and fixes.

## Subagent reasoning effort

Use optional `agents.reasoning_effort` to set effort by role in `build-feature` and `fix-bug`. The roles are `spec_check` for either kind of check, `worker` for a worker or debugger, `reviewer` for each reviewer and `shipper` for each shipper. For example, this fragment requests low effort only for Codex shippers.

```yaml
agents:
  reasoning_effort:
    shipper:
      codex: low
```

A role accepts a single effort name or a map from coding agent ID to effort name. The agent running the role supplies the map key. Names are 1 to 32 ASCII characters, starting with a lowercase letter and continuing with lowercase letters, digits, underscores or hyphens. The selected tool determines which names it supports. Leave the section, role or agent entry out, or use `session-default`, to omit the override without a warning.

The skills select effort for each fresh subagent independently of its model and keep the original effort when resuming an agent. If the selected tool cannot apply an override, the skills report it once per role per issue per batch. If a launch explicitly rejects the effort before work starts, they retry once with the same model and omit the effort override. See the [coding-agent guide](../skills/build-feature/coding-agents.md#reasoning-effort-at-launch) for supported options and fallback behaviour.

## Where specs and context live

A feature spec lives in one place for the whole project, set by `specs.location`:

- `repository` (the default when the key is absent): a file of `specs.folder`, linked from its issue.
- `issue`: the body of its issue, a user story with its acceptance criteria. `specs.folder` and `specs.file_name` are `none`; the issue's labels and state carry the status, `check-spec` writes its answers and checked line into the body, and the worker ticks the criteria there.

```yaml
specs:
  location: issue
  folder: none
  file_name: none
```

The project-wide spec (the product, its vocabulary, the conventions every feature shares) goes in `specs.product_context`: `none`, one path, or a list of repository paths (from the root), wiki pages and external pages. « Product context » in `factory-notes.md` says how an agent reads each one that is not a file, such as **Read a wiki page** or a connector. Every source is read where it is: nothing is cloned or copied, unless the person keeps a copy in the repository on purpose.

```yaml
specs:
  product_context:
    - README.md
    - https://github.com/acme/shop/wiki/Product
    - https://www.notion.so/acme/Shop-glossary-0123abcd
```

The product context never goes into `AGENTS.md`: the instructions file is loaded in every session, on every turn, and holds the rules for working on the code. The context is reference material: an agent reads it when a task needs it, and only the part the task touches.

Instructions for agents go to `AGENTS.md`. With Claude Code, `CLAUDE.md` imports it with a single `@AGENTS.md` line.

## Bug tickets

The optional `bugs` section says how the repository handles bug tickets. Without it, the repository does not use the bug skills, and the file stays valid.

```yaml
bugs:
  label: bug
  branch_name: "fix/NNN-short-name"
  pull_request_title: "fix: <Subject>"
  format:
    sections:
      observed: "## Observed"
      expected: "## Expected"
      steps: "## Steps to reproduce"
      environment: "## Environment"
```

- `label`: the label that marks an issue as a bug. It must differ from every label of `issues.labels`, ignoring letter case (labels are case-insensitive on GitHub): otherwise `build-feature` would take bugs, or a flow label would mark every issue as a bug. The schema cannot compare two fields, so `setup-factory` enforces it.
- `branch_name`: the branch of a fix, with `NNN` (the issue number) and a short name, like `build.branch_name`.
- `pull_request_title`: the pull request title of a fix, with `<Subject>`, like `build.pull_request_title`.
- `format.sections`: the exact headings of a bug report: what happens (`observed`), what should happen (`expected`), how to make it happen (`steps`), and where (`environment`).

A bug report always lives in the body of its issue, whatever `specs.location` says. It reuses the depends-on and checked lines of `specs.format`, and no other key of it. Its title is a plain name, with no number part. A bug issue carries `bugs.label` instead of `issues.labels.spec`, plus the same flow labels as a spec (`ready`, `working`, `review`, `needs_spec`, `blocked`): `build-feature` takes only issues with the spec label, so it never takes a bug.

A bug goes through `report-bug` → `check-bug` → `fix-bug`. [`report-bug`](../skills/report-bug/SKILL.md) interviews you on the bug, reads the code to name the files it probably lives in (a `Likely in:` bullet of the environment section), shows you the open bugs that look like it, then opens the issue with `bugs.label` and runs `check-bug` with you; it adds the ready label when nothing is left open. It never runs the app or the tests: reproducing is `fix-bug`'s first step. [`check-bug`](../skills/check-bug/SKILL.md) is to a bug report what `check-spec` is to a spec: it writes the checked line once the four sections are filled, the steps can be followed without guessing and the expected behaviour can be asserted by a test. Before a fix, it posts its questions on the issue and moves it to the needs-spec label instead.

[`fix-bug`](../skills/fix-bug/SKILL.md) is `build-feature` for the bugs of the queue (`bugs.label` and the ready label), oldest first, within `build.parallel_workers`. It runs `check-bug` before a fix on a report without a checked line, then starts one debugger per bug, on a branch named after `bugs.branch_name`. The debugger writes a test that fails on the unchanged code for the reported reason (its output stays in `repro.log` of the branch's factory folder), finds the root cause (a `## Root cause` section of the pull request body), makes the smallest fix, fixes the same mistake wherever it gives a wrong result, and keeps the test as a regression test. After 3 attempts with no failing test, or when the behaviour is what a spec asks for, it changes no code, asks on the issue and moves it to the needs-spec label. The fix is then reviewed, scored, shipped and merged as a feature, its pull request titled after `bugs.pull_request_title`, with gates of its own: « One issue » requires `bugs.label`, and « No spec » requires that no spec changes.

A fix has [its own reviewer](../skills/fix-bug/reviewer.md), on top of `build-feature`'s. Every round, it runs the branch's test files on the main branch's code, in a temporary worktree (output in `repro-main.log` of the branch's factory folder): the fix is trusted only when a test fails there on an assertion. A test that passes on main, fails before any assertion (an import of a function the fix adds), or no test at all is a `blocker` finding sent back to the debugger. When the defect is in test code, copying the test files copies the fix too: for a branch that changes no product code and whose tests pass there, the debugger gives the fix as a patch (`fix.patch` of the factory folder), the reviewer checks it holds the fix alone, leaves it out and runs the tests again, and the serenity report says the reproduction was proven that way. It checks the `## Root cause` section on main's code, and a fix that hides the symptom (special-casing the input, swallowing the error, raising a timeout, changing the test instead of the wrong code) is a `major` finding. Two gates follow from it: « Reproduced » (the test failed on main on an assertion) and « Root cause » (the section exists and the reviewer confirmed it).

The serenity report of a fix has two more lines right after its `Review:` line, in a fixed format that FactoryDeck reads:

```markdown
Root cause: total() starts its loop at index 1, so the first line of a cart is never added.
Reproduced: failed on main
```

`Root cause:` holds one sentence of at most 200 characters (cut with `…`), or `none`. `Reproduced:` is one of `failed on main`, `passed on main`, `did not run on main` and `no test`. A feature's report does not have them.

## Serenity rules

`build-feature` and `fix-bug` merge a pull request on their own only when its gates pass and its serenity score reaches `build.serenity_threshold`. The score starts at 100 and subtracts the points of each rule that applies, from [the default table](../skills/build-feature/serenity.md#2-score); [project-rules.md](../skills/build-feature/project-rules.md) is how the orchestrator applies a project's rows. A project changes those rules in a `## Serenity rules` section of `docs/agents/factory-notes.md`, with a table `| Id | Signal | Points |`. `setup-factory` writes `None.` under it and asks nothing: with no section, or a section whose first non-empty line starts with `None.` and that holds no table (whatever follows on that line and on the next lines is ignored), the default table applies. The gates, the threshold and the merge decision stay as they are.

The ids of the default rules, in their order (tiers in brackets): `fixed-finding`, `blocker-major`, `rejected-finding`, `open-minor`, `reviewer-confidence` (`medium` / `low`), `product-choice` (`cosmetic` / `visible` / `behavior` / `data`), `partial-proof`, `undeclared-limit`, `unread-context`, `ci-fix`, `rerun`, `size` (more than 2000 / 4000 lines), `migration` (only new tables, columns or indexes / anything else), `dependency`, `shared-change`, `rebase-review`, `other`.

Each row is one of four kinds:

- A default id with a `Signal`: replaces that rule's signal and points.
- A default id with an empty `Signal`: keeps the default signal and replaces its points. On a rule with tiers, one number applies to every tier and drops the default caps, or one part per tier, separated by `/`, replaces them in order, each part holding the tier's points and, if you want one, its cap (`−1 (at most −5 in all) / −3 / −10 / −25` for `product-choice`: only `cosmetic` keeps a cap).
- A default id with `Points` `off`: removes that rule. When its signal occurs, the report still lists it with 0 points.
- Any other id, with a `Signal`: adds a rule. It applies whenever its signal occurs, on top of any default rule the same fact fits. A signal that needs judgement is judged by the orchestrator from the diff, the gates and the reports.

How the section is read: the first `## Serenity rules` heading of the file counts, and in it the first table whose first three header cells are `Id`, `Signal` and `Points` (any letter case). Any separator row (`---`, `:---`, `---:`) works, cells are trimmed, `\|` is a literal `|` inside a cell, columns after the third and anything else in the section are ignored, and one pair of backticks around an id is removed. A section with no such table whose first non-empty line does not start with `None.` uses the default table, and the report says `Project rules ignored: no table.`

A row is valid when its id is 1 to 40 characters of `a-z`, `0-9` and `-`, starting with a letter; its `Points` is `off` in any letter case (on a default id only), or a text holding at least one whole number, every number other than `0` preceded by a minus sign (`−10`, `-3 each, at most -9 in all`, `0`); an empty `Signal` on a rule with tiers has `off`, one number, or one part per tier with its points and an optional cap, and on a rule without tiers holds no `/` (`| rejected-finding | | −5 / −10 |` is a `tier mismatch`: nothing says which number applies; `−2 each, at most −10 in all` is fine); and a new id has a `Signal`. Points only deduct: a cap written without a sign, `at most 3 times`, makes the row invalid; write `at most −9 in all`. An invalid row is ignored (the default rule of its id still applies), the rest of the section applies, and the report names it with the first reason that fits: `invalid id`, `unknown id` (`off` on an id that is not a default one), `no points` (empty, no number, or a decimal), `positive points`, `tier mismatch`, `no signal`, `duplicate id` (the first valid row of an id wins).

The rules are always read from the main branch, each time a pull request is scored: a branch that edits the section is scored by the rules already on main. List `docs/agents/` under `protected_paths` so that a person reviews every change of the rules.

```markdown
## Serenity rules

| Id | Signal | Points |
| --- | --- | --- |
| rejected-finding | | −5 |
| `migration` | | off |
| auth-change | A file under `src/auth/` changes | −30 |
```

The report then lists `- −5 (project rule rejected-finding): …`, `- 0 (project rule migration, off): …` when a migration was added, and `- −30 (project rule auth-change): …`, with the line `Rules: project (1 changed, 1 added, 1 off).` after the `Review:` line.

## Requirements

- `git`.
- With a Linear or Jira tracker only: `curl` (7.76 or later for Jira), a Linear API key in `LINEAR_API_KEY` or `JIRA_EMAIL` and `JIRA_API_TOKEN`, and `awk` for Jira.
- **GitHub**: the [GitHub CLI](https://cli.github.com/), logged in (`gh auth login`). **GitLab**: the [GitLab CLI](https://gitlab.com/gitlab-org/cli), logged in (`glab auth login`). GitLab's blocking links between issues need Premium or Ultimate; on the free tier, dependencies live in each spec's depends-on line, which the skills read anyway.
- A POSIX shell for `build-feature`'s gates: any Linux or macOS shell, Git Bash or WSL on Windows.

To install the skills, see the [README](../README.md#install). For the hard limits around the agents, see [Guardrails](guardrails.md).
