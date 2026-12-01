---
name: setup-factory
description: "Configure this repository for the factorydeck skills: git host (GitHub or GitLab), coding agents, spec format, labels, check command, merge policy and guardrails, written to docs/agents/. Run once before write-spec, check-spec or build-feature, and again when the workflow changes."
disable-model-invocation: true
---

# Set up the factory

Write `docs/agents/factory.yml`, `docs/agents/factory-notes.md` and `docs/agents/git-host.md`, the configuration every other factorydeck skill reads, from what the repository already does. This is a prompt-driven setup, not a script: explore, present what you found, confirm with the person, then write.

## 1. Explore

Read what exists; assume nothing:

- `git remote -v`: the git host. A `github.com` remote is GitHub; `gitlab.com` or a self-hosted GitLab is GitLab. Check that its CLI is installed and logged in: `gh auth status` or `glab auth status` (in WSL with only the Windows CLI, `gh.exe` or `glab.exe`). No remote: ask for the repository and wire it (`git remote add origin <url>`).
- `docs/agents/factory.yml`, `docs/agents/factory-notes.md` and `docs/agents/git-host.md`: an earlier run. Start from their values and change only what the person changes. A `factory.yml` of `version: 1`: move `checks.notes`, `build.commit_notes`, `build.main_branch_protection_notes` and `reviewer_rules` to the sections of `factory-notes.md` (one bullet per reviewer rule), delete those keys and set `version: 2`. A `git-host.md` that lacks an operation of the template gets it, with its command checked as in step 3.1. A `docs/agents/factory.md` from a version before 0.4: carry its values into both files, then delete it.
- `AGENTS.md`, `CLAUDE.md`, `README.md`, `CONTRIBUTING.md`: the languages used, the commit convention, the definition of done.
- The coding agents in use: `.claude/`, `.codex/`, `.github/copilot-instructions.md`, `.cursor/`, `.gemini/`, `.agents/`, and what the instructions files mention.
- The check command: package scripts, `Makefile`, `justfile`, CI config (`.github/workflows/`, `.gitlab-ci.yml`). Pick the one command that runs format, lint, types and tests together. None: propose the sequence CI runs.
- Existing specs or design docs (`docs/`, `specs/`, `rfcs/`, ADRs): their folder, file names, headings and status lines. Keep that format rather than imposing the template's.
- Specs written in issues: **Read an issue** on up to 5 recent issues that look like specs (those of a spec label when one exists, otherwise recent issues with acceptance criteria or a user story), and note the headings and lines they share (`### Acceptance criteria`, `**Done when**`, `Depends on:`).
- Bug reports: **Read an issue** on up to 5 recent issues, open or closed, with the label that marks bugs (`bug`, or one that plays that role), and note the headings they share (`## Observed`, `### Steps to reproduce`).
- Project-wide context: a product README or docs folder, links in them to a wiki or an external tool (Notion, Confluence, Google Docs), and whether the git host's wiki has pages.
- Labels (**List labels** in the git host file you are about to pick). Reuse labels that already play a role.
- A verification skill (`verify-*` in a skills folder).
- Lint, type, test, formatter and CI configs: they become protected paths.

## 2. Present and ask

Summarise what you found, then go through these sections in order, one section per question, recommended answer first so the person can accept it in a word. Skip a section the exploration settled beyond doubt. Ask in the person's language.

- **Git host**: GitHub or GitLab, recommended from the remote. Something else: say these skills support GitHub and GitLab, and stop.
- **Agents**: which coding agents work on this repository (Claude Code, Codex, GitHub Copilot, others). It decides the instructions file, the skills folder and the guardrails ([coding-agents.md](coding-agents.md)). Then the model of each role, among the models the person's agents and plans offer (ask; never assume a provider): recommend the most capable for spec checks and reviews, a strong one for workers, the cheapest that can follow a checklist for shippers, and `session-default` when the person does not want to choose.
- **Project name** (`project.name`, optional): the name tools such as FactoryDeck show for the project, recommended from the README title or the package name. None, or the same as the root folder name: leave `project` out of `factory.yml`.
- **Dashboard** (`dashboard.url`, optional): whether the project sends its sessions to a FactoryDeck instance, through the `factorydeck` CLI. The recommended answer is the existing `dashboard.url` on a later run, otherwise `none`. A later run keeps an existing `dashboard` section as it is unless the person changes it.
  - `none` on a first run: no `dashboard` section; skip step 3.8.
  - `none` when `dashboard.url` exists: ask the person to confirm, saying that once the change is committed, no developer's CLI sends this project's sessions any more. Confirmed: remove the section (the template's commented one stays); installed hooks stay but send nothing for this project; skip step 3.8. Not confirmed: keep the section.
  - A URL: refuse one without `http://` or `https://` (any letter case), or with a user name or password, and ask again. Reduce a new one to its origin, as the CLI does: scheme and host in lower case, a non-ASCII host in punycode, no default port, path, query, fragment or trailing `/` (`https://Deck.example.com/team/` becomes `https://deck.example.com`). A loopback or plain `http` origin: warn `This address is committed for the whole team.` and go on.
  - The origin goes into commands, and a kept one comes from a file anyone can edit: before any command, check that after `://` it holds only ASCII letters, digits, `.`, `-`, `:`, `[` and `]`. Anything else is refused and asked again. In every command below, `<origin>` is this checked origin, in quotes.
  - Check it once each time a URL is the answer, a kept one included: `GET <origin>/api/health` without following redirects, `curl -sS -g --max-time 10 -w '\n%{http_code} %{redirect_url}' '<origin>/api/health'`, whose last line is the status code, then the redirect target. Without `curl`, use your fetch tool; without either, the result is « no answer ». It is a FactoryDeck instance when the body is JSON with a `status` field, whatever the status code (`503` while its database is down still counts). A redirect: say `redirects to <Location>` and offer that address's origin, checked like any new URL (the CLI does not follow redirects either). Anything else (no answer, another body, a certificate error): say `<origin> does not answer as a FactoryDeck instance (<reason>).` In both cases, offer to keep the URL anyway (an instance not online yet), give another one, or answer `none`.
- **People**: the language for issue comments, questions and pull request bodies, and who to hand work to.
- **Checks**: the check command, and the services it needs (a `docker-compose.yml`, a database in the CI config): propose a services check that fails fast when they are down (`docker info` then the compose health check, for example) and the start command, or none. Offer the stop gate (on by default; see [coding-agents.md](coding-agents.md) for which agents it reaches). No verification skill: offer `/create-verification-skill` for later.
- **Specs**: first where a feature spec lives (`specs.location`): files of the repository (recommended when a specs folder was found) or the issues themselves (recommended when the issues hold acceptance criteria and no specs folder exists). One location for the whole project. Then, for `repository`, the folder and the file name; for `issue`, both are `none`. Then the format: specs that already exist, in files or issues, keep theirs: fill `specs.format` with the strings they share; when they share none, propose the template's. With `issue`, the status line is not written in the body (labels and the issue's state carry the status), but `status_line` and `status_values` stay filled.
- **Product context** (`specs.product_context`): the project-wide context agents read when a task needs it: files of the repository (paths from the root; refuse `~` and absolute paths, which other machines lack), wiki pages, external links, or `none`. Read each source that is not a file once, where it is and the way a background agent would: **Read a wiki page** for a page of the git host's wiki, the agent's connector or fetch tool for an external page. One that fails: tell the person, and offer a copy in the repository that they keep up to date (list the copy instead) or to leave the source out. Write how each source is read under « Product context » in `factory-notes.md`. The product context never goes into the instructions file: it is loaded in every session and holds the rules for working on the code, while the context is read on demand, only the part a task touches.
- **Issues**: the labels (defaults unless the repository already has its own), and how dependencies are recorded: GitLab blocking links need Premium or Ultimate; without them, the spec's depends-on line is the record.
- **Bugs** (`bugs`): whether the repository uses bug tickets: issues marked by a label whose body is a bug report, beside the specs. Asked even on a later run whose `factory.yml` has no `bugs` section. No: leave the section out of `factory.yml`. Yes:
  - the bug label: an existing label that plays the role (such as `bug`), else `bug`. Refuse one equal to a label of `issues.labels`, compared without letter case: say which label it clashes with, and ask again, because `build-feature` would take the bugs or every issue would read as a bug;
  - the report headings: those the bug issues read in step 1 share, else the template's;
  - the fix branch name (with `NNN` and a short name) and pull request title (with `<Subject>`), taken from the repository's convention like those of **Build**, never imposed: a repository without one keeps plain subjects.
- **Build**: parallel workers; review rounds (2 by default: the reviews of a branch before it ships, each followed by the builder's fix when it has findings); the commit convention, branch name and pull request title, taken from the repository (instructions files, a commit hook such as commitlint, lefthook or husky, `git log --format=%s -30`, `git branch -r`) and never imposed: a repository without one keeps plain subjects; auto-merge (on: a pull request whose gates pass and whose serenity score, computed before its push, reaches the threshold merges as soon as its CI passes; off: every pull request goes to the person).
- **Code comments** (`build.code_comments`): offer the three options, with the one the instructions files point to as the recommendation, `directives-only` when they say nothing: `directives-only` (tool directives only, no descriptive or documentation comment, no why), `documentation` (also documentation comments such as TSDoc or docstrings, and a rare why), `any` (the instructions files decide).
- **Protected paths** and **rules for the reviewer**: propose them from what you read; the person adds the rules no tool enforces.
- **Notes**: what a builder must know to run the checks and prove its work (narrower commands, a service to stub, a limit of the machine), and the full commit convention with an example per kind of change. They go in `docs/agents/factory-notes.md`, with the rules for the reviewer.

## 3. Write

Show the person the three files complete before writing them; let them edit. Then:

1. `docs/agents/git-host.md`: copy [git-host-github.md](git-host-github.md) or [git-host-gitlab.md](git-host-gitlab.md), fill the repository and the CLI's name, and **check every command against the installed CLI**: run `<cli> <command> --help` for each one and fix any flag it does not have. CLIs change; a wrong flag here breaks every build. Run the read-only ones for real (**List labels**, **List the queue**). When the CLI cannot read the repository from the clone (a Windows `gh.exe` or `glab.exe` under WSL fails with « dubious ownership » or « not a git repository »), add `--repo <owner>/<repo>` (`-R` for `glab`) to every command that does not already name it.
2. `docs/agents/factory.yml`: from [factory-template.yml](factory-template.yml), keeping its comments and its first line (the schema link), with no `<placeholder>` left. A setting with nothing to say is `none`, `""` or `[]`. A dashboard: uncomment the `dashboard` section and set `url` to the origin, or keep an existing section as it is when the person did not change it. Check it against [factory.schema.json](factory.schema.json) when a validator is at hand (an editor with the YAML language server, `check-jsonschema`); otherwise read it against the schema yourself. Keep to plain block YAML, one key per line: the stop gate reads it with a shell parser.
3. `docs/agents/factory-notes.md`: from [factory-notes-template.md](factory-notes-template.md), keeping its headings, with « None. » under a section with nothing to say.
4. Create the missing labels (**Create a label**), the bug label included.
5. The instructions file, the project skills folder, the guardrails, the stop gate and the subagent settings for each agent in use: follow [coding-agents.md](coding-agents.md).
6. Add this pointer to the instructions file:

   ```markdown
   ## Agent workflow

   Specs, labels, checks, models and merge policy for agents: `docs/agents/factory.yml`; notes on checks and commits, and the rules for the reviewer: `docs/agents/factory-notes.md`. Git host commands: `docs/agents/git-host.md`.
   ```

   This pointer is the only mention of specs and product context in the instructions file.

7. Main branch protection is the real merge gate, because a rule in prose can be argued with and a platform setting cannot. Offer **Protect the main branch**, and with auto-merge on, **Allow auto-merge**: the git host then merges a scored pull request once its CI passes. Refused or not available: set `build.main_branch_protection` to false and say why under « Main branch protection » in `docs/agents/factory-notes.md`, so the person knows the gate is prose only.

8. With a dashboard, offer to set up the `factorydeck` CLI on this machine, and nowhere else. Show each command, the `factorydeck` checks included, and run it only once the person agrees. When the person declines, or a command fails, print the commands that remain for them to run later, and go on: the files are written either way. A check whose answer means « skip » or « run it » is not a failure.
   1. First, `node --version`. Missing or below 22: say `The factorydeck CLI needs Node 22 or later.`, print the commands below (item 5 included when it applies) and run none.
   2. `npm install -g factorydeck`. Skip it when `factorydeck --version` answers and `factorydeck hooks --help` exits 0. When `factorydeck` answers but `hooks --help` exits 2 (an older CLI), offer `npm install -g factorydeck@latest` instead.
   3. `factorydeck login '<origin>'`. First run `factorydeck status --server '<origin>'`: log in only when it says `Not logged in to <origin>.` or the origin's line ends with `token refused`; otherwise skip, because a new login replaces the token. The login waits up to 10 minutes for the person's approval: run it in the background with a timeout of at least 10 minutes, and pass its `Open <url> and check the code <code>` line to the person as soon as it appears. When you cannot run it that way, print the command for the person's own terminal.
   4. `factorydeck hooks install`. Pass its lines to the person word for word, notices included (such as `notify already used by …`, or under WSL `Claude Code (Windows): run factorydeck hooks install from Windows.`).
   5. For each agent of **Agents** that gets no hook from this command ([coding-agents.md](coding-agents.md), « Sending sessions to FactoryDeck »), offer `factorydeck schedule install` too (one install covers them all), with one line per such agent: `<agent> has no hook: its sessions are sent every 10 minutes.` when the CLI reads its sessions, else `<agent> has no hook: the schedule will send its sessions once the CLI reads its logs.`

   Then tell the person:
   - `Ask a manager for an account on <origin> and to add <remote> in Projects, if not done yet.` `<remote>` is the `origin` remote of the repository as the Projects page shows it, `<host>/<path>` (`github.com/owner/repo`): the host in lower case without user or port, the path in lower case without `.git` or a trailing `/`. Never show the raw URL, which may hold credentials. Without an `origin` remote, say instead: `This repository has no origin remote: its sessions will arrive with no project.`
   - When the hooks take effect, as [coding-agents.md](coding-agents.md) says: for one that only a new session loads, say the sessions are sent `from your next session`.
   - Last: `Once docs/agents/factory.yml is committed and merged, developers who clone the project only run: npm install -g factorydeck, factorydeck login <origin>, factorydeck hooks install.`

Done when no file has a placeholder, every command in `docs/agents/git-host.md` matches the installed CLI's help, every label exists on the git host, the check command passes on the main branch (run it once), and, with a dashboard, the CLI commands run or printed. Tell the person what was written, and that `/write-spec` starts the first spec.
