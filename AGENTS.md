# FactoryDeck skills

A plugin of Agent Skills for running a software factory of coding agents on any project, with any coding agent, on GitHub or GitLab. See `README.md`.

## Rules for every change

- **No dependencies.** Skills are Markdown that call `git` and the git host's CLI (and `curl`, for a Linear or Jira tracker only, plus `awk` for Jira). A script is the last resort, and then POSIX `sh` only (no bash-isms, no `jq`, no Node or Python): it must run with `dash`.
- **No project in the skills.** Never name a repository, path, label, language, stack or command of a particular project. Anything project-specific is read from `docs/agents/factory.yml`, or from `docs/agents/factory-notes.md` when it needs more than a value; a new setting goes in `skills/setup-factory/factory-template.yml` and `factory.schema.json` (or a section of `factory-notes-template.md`), and in the questions of `setup-factory`.
- **No agent in the skills.** Write « start a background agent », not a tool name. What differs between coding agents lives in `skills/setup-factory/coding-agents.md` and `skills/build-feature/coding-agents.md`, one row per agent, with a fallback for agents not listed. Instructions files are `AGENTS.md`.
- **No git host in the skills.** A skill names an operation in **bold** (**Open a pull request**); its command lives in both `skills/setup-factory/git-host-github.md` and `git-host-gitlab.md`. An issue operation (**Read an issue**) lives in the four tracker templates, `tracker-github.md`, `tracker-gitlab.md`, `tracker-linear.md` and `tracker-jira.md`, with the same name. A new operation goes in both files, with the same name.
- **One source of truth.** Each rule lives in one file; others point to it. A setting `gates.sh` reads stays a `key: value` line two spaces under its top-level section, in plain block YAML.
- Every skill folder is listed in `.claude-plugin/plugin.json` and has `agents/openai.yaml` (Codex metadata; `allow_implicit_invocation: false` for a skill with `disable-model-invocation: true`). Bump the plugin `version` when a change should reach installed users.
- Adapted material keeps its credit in `CREDITS.md` and in the skill.
- Write skills in English, for an agent reading them cold. Before writing one, read `skills/retro/writing.md`.

## Check before committing

```bash
for f in .claude-plugin/*.json skills/setup-factory/factory.schema.json; do python3 -m json.tool "$f" >/dev/null || echo "invalid: $f"; done
```

```bash
dash -n skills/build-feature/gates.sh
```

```bash
for d in skills/*/; do [ -f "$d/SKILL.md" ] && grep -q '^name:' "$d/SKILL.md" && [ -f "$d/agents/openai.yaml" ] || echo "incomplete: $d"; done
```

```bash
for t in gitlab linear jira; do diff <(grep -o '^- \*\*[^*]*\*\*' skills/setup-factory/tracker-github.md | sort) <(grep -o '^- \*\*[^*]*\*\*' skills/setup-factory/tracker-$t.md | sort); done; diff <(grep -o '^- \*\*[^*]*\*\*' skills/setup-factory/git-host-github.md | sort) <(grep -o '^- \*\*[^*]*\*\*' skills/setup-factory/git-host-gitlab.md | sort)
```

```bash
sh skills/setup-factory/adf-check.sh skills/setup-factory/adf-template.json && dash -n skills/setup-factory/adf-check.sh
```

```bash
grep -rnE '\b(gh|glab) ' skills --exclude-dir=setup-factory --include=SKILL.md --include=worker.md --include=reviewer.md --include=shipper.md --include=serenity.md
```

The adf-check line prints `ok: …`; the others must print nothing (the last one: CLI commands belong in the git host files). Then try the changed skill on a real repository.

## Evals

`evals/` holds test cases for `check-spec`, `check-bug` and the reviewer of `build-feature`, each with a small synthetic app and its graders. They call a model and cost money: no CI runs them.

- **When you change one of these skills, run its cases before and after the change**, at least 2 runs each, and give both results in the pull request. The tags are `check-spec`, `check-bug`, `reviewer`, and `severity` for the levels of the reviewer's findings only.
- When a skill gets something wrong on a real project, add a case that reproduces it, with synthetic names and data.
- When the behaviour you want changes, update the graders in the same pull request.

```bash
claude plugin eval . --tag severity --ablation none --scaffold --runs 2 --model claude-sonnet-5-6 --judge-model claude-sonnet-5-6 --max-cost-usd 5
```

`--scaffold` runs the `fixture.sh` of each case. Without `--ablation none`, each case also runs without the plugin, which shows what the skill adds and about doubles the cost. Results go to `evals/results/`, which is not committed.
