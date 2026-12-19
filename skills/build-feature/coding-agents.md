# Starting and talking to agents

`build-feature` needs four things from the coding agent that runs it. Each one has a fallback, so the workflow runs everywhere; the fallbacks cost tokens or independence, never correctness.

| Need | Claude Code | Codex | Without it |
| --- | --- | --- | --- |
| **Start a background agent** with a prompt and its description (`SKILL.md`) | `Agent` tool with `run_in_background: true` and the description in `description` | `spawn_agent` (needs `multi_agent = true` under `[features]` in Codex's `config.toml`), with the description written as its `task_name` (`review_12`) and as the first line of its prompt (« Codex: the task name » below) | Run the role yourself, one issue at a time (see below) |
| **Start several at once** | several `Agent` calls in one message | several `spawn_agent` calls in one response | One at a time |
| **Wait for a report** | you are notified when one finishes; never poll | `wait_agent` | — |
| **Write to an agent that already reported** | `SendMessage` with its id | send it input if the installed Codex can; otherwise the fallback | Start a fresh agent with the same role, worktree and the message (see below) |
| **Wait for an external change** (step 5b: a pull request a person merges) | `Monitor` with a loop that exits when the change happens, or a scheduled wake-up when Monitor is missing; you are notified, never poll yourself | a background shell loop it is told about when it exits, if the installed Codex has one | Tell the person « say when #<pr> is merged », and resume at step 5b when they do |
| **Start an agent on the model of its role** (`agents.models` of `docs/agents/factory.yml`, or the issue's model label for a worker, a debugger and a reviewer: « Model labels » of `SKILL.md`) | the `model` parameter of `Agent` | the model option of `spawn_agent`, if the installed Codex has one | The session's model |

Other agents (GitHub Copilot, Gemini CLI, Cursor, …): use their subagent or delegation feature when it can run a prompt in a given directory and return its final message; otherwise use the fallbacks.

## Reasoning effort at launch

Use `agents.reasoning_effort` from `docs/agents/factory.yml` for every fresh subagent in `build-feature` and `fix-bug`. Select `spec_check` for either check, `worker` for the worker or debugger, `reviewer` for each reviewer and `shipper` for the shipper. Use the role's string directly, or the entry for the coding agent running the batch when the role has a map. If the setting, role or agent entry is absent, or the value is `session-default`, omit the override without a warning.

Choose the model and effort independently. An issue model label changes only the model. Apply the effort to the child invocation alone. Leave the parent session, global configuration and environment variables alone. A resumed subagent keeps its original effort.

| Coding agent | Per-launch effort option |
| --- | --- |
| Claude Code | `effort` on a non-fork `Agent` call when the installed tool exposes it (v2.1.292 or later). The model determines the available effort levels. An existing `CLAUDE_CODE_EFFORT_LEVEL` takes precedence. [Claude Code subagents](https://code.claude.com/docs/en/sub-agents#choose-an-effort-level) |
| Codex | `reasoning_effort` on `spawn_agent` when the active tool schema exposes it. The model and tool determine the supported levels. [Codex spawn tool schema](https://github.com/openai/codex/blob/main/codex-rs/core/src/tools/handlers/multi_agents_spec.rs) |
| Others | Use a documented per-launch effort option exposed by the active subagent tool. |

- If the requested override cannot take effect, including when there is no per-launch option or you run the role yourself, omit it and use the normal launch or in-session fallback.
- If the launch explicitly rejects the effort before work starts, retry that launch once with the same model and only the effort override removed.
- If the launch reports a model error before work starts, follow [the model refusal rule](SKILL.md#model-labels). Keep the selected effort for the model retry unless it was already dropped in this launch sequence.
- Once work starts, handle a failure as a failure of that role. Never retry it as a launch rejection.
- If the requested override is unavailable, rejected or confirmed to have been ignored, tell the person once per role per issue per batch: `Issue <reference>: <role> reasoning effort <effort> not applied (<reason>).` Only report an effective effort when the agent confirms it.

## Codex: the task name

Codex encrypts the prompt of a subagent in its logs, so FactoryDeck reads the role and the issue of a Codex subagent from `task_name`. Every `spawn_agent` call, for every role, sets `task_name` to the agent's description from `SKILL.md`, written this way:

| Description | `task_name` for `#12` | `task_name` for `ENG-12` |
| --- | --- | --- |
| `Worker for <reference>` | `worker_for_12` | `worker_for_eng_12` |
| `Review <reference>` | `review_12` | `review_eng_12` |
| `Ship <reference>` | `ship_12` | `ship_eng_12` |
| `Debug <reference>` | `debug_12` | `debug_eng_12` |
| `check-spec <reference>` | `check_spec_12` | `check_spec_eng_12` |
| `check-bug <reference>` | `check_bug_12` | `check_bug_eng_12` |

- **Always the issue, never the role alone**: `review` or `worker` ties the agent to no issue. Add no other word: `review_12_retry` is not read.
- **A later agent of the same role and issue** (a second review round, a fresh worker, a launch retry) adds its number, from 2: `review_12_2`, then `review_12_3`. Codex refuses a name that is already taken.
- **The first line of the prompt** is still the description (`Review #12`), alone, as plain text; the prompt the step gives starts on the second line. A Codex whose `spawn_agent` has no `task_name` is read from that line.

## Every role

Workers, debuggers, reviewers and shippers follow these rules from their first command. Each one removes calls that real runs saw refused or failed, whatever the language of the repository.

- **A command fails only when something failed.** A step whose failure is a normal answer (a search that finds nothing, a file that may be missing, two files that differ, a status command that exits non-zero while checks are pending) ends with `|| true`, or goes in a call of its own. A build, a test or the check command keeps its exit code.
- **Name a secrets file only to test that it exists.** A file git ignores that holds secrets (`.env`, a local settings, properties or credentials file) is often denied to agents, and a denial refuses the whole chained command around it. Run `test -e <file> && echo present || echo missing` in a call of its own; never list it (not even with other paths, as in `ls -la .env node_modules`), read, grep, print, source or copy it. A value it holds reaches you through the command that needs it: run that command (the app, a test, a migration), which reads the file itself.
- **Wait on a condition, never on a fixed delay.** For CI, **Watch CI** returns when the checks end: run it as soon as there is something to wait for, not after a first look at the checks; for a server or a file, loop on the condition with a bound (`for i in $(seq 1 60); do <check> && break; sleep 2; done`). Run either as « Wait for a long command » below says.
- **Open a file you will change with the agent's file-reading tool, not the shell.** Printing it with `cat`, `sed` or `grep` shows you the text but does not count as reading it, so the first edit is refused (« Edit a file » below). Keep the shell for files you only look at; when you decide to change one you printed, open it with the reading tool before the first edit. Send an edit only when it changes the text.
- **Change a file with the edit tool, never with an inline script.** A multi-line `perl -0pi`, `sed -i`, `node -e` or `python3` heredoc breaks on quotes, `|` and `\n`, and a runner may have no `python3`. Use the edit tool for any change that spans lines or carries quotes; keep `sed -i` for a one-line, quote-free substitution.
- **Run the CLI the git host file names, and fall back to its plain name.** When `docs/agents/git-host.md` names a Windows CLI (`gh.exe`, `glab.exe`) and `command -v` does not find it (a runner on native Linux), run the same command with `gh` or `glab`. Test it once in a call of its own: `command -v gh.exe || command -v gh`.
- **Match the CLI's own flags.** `gh pr view` has no `--head` (find a branch's pull request with `gh pr list --head <branch>`), and `--comments` does not combine with `--json` (read `--json comments` instead). A `hint:` line on stderr is not an error.
- **Never `pkill -f` a pattern your own command line contains.** The shell running it matches too, and the command dies with exit 144. Write the pattern as `"[d]emo.ts"`, or stop what you started by its process id or with the agent's task stop.

| Need | Claude Code | Codex | Without it |
| --- | --- | --- | --- |
| **Edit a file** | open it with the `Read` tool in this session before `Edit` or `Write`, including a file you only printed with `cat`, `sed` or `grep`, and a new file you overwrite after writing it with the shell; an `Edit` whose old and new text are equal is refused | `apply_patch` on lines you have read | the agent's edit command, on lines you have read |
| **Wait for a long command** | as a background agent (every role here): run the command itself in the foreground with the shell tool's longest `timeout` (`600000` ms), and run it again if it times out; your turn ending is your report, so a background command, a `Monitor` or a `sleep` leaves you nothing to wait on (a `sleep` of more than a few seconds is refused anyway). As the orchestrator: `run_in_background: true`, then wait for its notification (« In a non-interactive run » excepted) | run it in the foreground with a long enough timeout | run it in the foreground |
| **Task list and summary** | none: the task-list and wrap-up tools of the desktop app (`update_plan`, `wrap_up`) are refused to sub-agents | none | none: the report is the only output |

## Fresh agent instead of a message

The worktree and the pull request body file hold the worker's state. A fresh worker given « You are resuming issue <reference> in worktree `<path>`. Read `<skill dir>/worker.md`, then the pull request body at `<path to body>` and `git log origin/<main>..HEAD`, then handle this: <the message> » picks up where the last one stopped. It costs a re-read of the issue and the diff, not a rebuild. It starts on the model of its role, the issue's model label included (« Model labels » of `SKILL.md`).

Its description is its role's, never one that names what it was started for, such as « Rework » or « Rebase »: `Worker for <reference>` (`Debug <reference>` in `fix-bug`) for review findings, CI fixes and the conflict of step 4b. The shipper that rebases a pull request in step 5 is `Ship <reference>` in the same way.

## In a non-interactive run

Some runs end when your turn ends (`claude --print`, `codex exec`): a background agent's report, a `Monitor` event or a wake-up never reaches you there, and ending your turn to wait for one ends the work unfinished. You are in such a run when the prompt that started you says so, or when the person is not there and no notification can resume you. Otherwise keep the table at the top of this file.

In such a run, as the orchestrator:

- **Start every agent in the foreground** and wait for its result before going on. Claude Code: the `Agent` tool without `run_in_background: true` (set it to `false` where the tool starts agents in the background by default). Codex: `spawn_agent` (named as « Codex: the task name » says), then `wait_agent` until it finishes. Another agent: the form of delegation that returns the result within your turn, or « Without background agents » when it has none.
- **One issue after another:** take an issue as far as `SKILL.md` goes without a person before you start the next issue's first agent. Only the parallelism of `build.parallel_workers` is lost. Each agent is still a fresh, separate agent with its own description, so the review stays independent: it costs no points, and the score breakdown says nothing about it.
- **A message to an agent that already reported** goes through the table's way only when the answer comes back within your turn (Codex: send it input, then `wait_agent`). Claude Code's `SendMessage` resumes the agent in the background: start a « Fresh agent instead of a message » in the foreground.
- **Run your own long commands in the foreground** too, as the other roles do (« Wait for a long command »).
- **Step 5b: do not watch.** End the run with step 7's report, naming the pull requests that wait for a person.
- **Never end your turn while an agent or a command you started still runs.**

## Without background agents

Run the roles yourself, one issue at a time, in the order of `SKILL.md`, working in the issue's worktree:

- Read `worker.md` and build; then **clear what you know of the build** before reviewing: start a new session or conversation for the review if your agent allows it, so the reviewer reads the branch cold. A review by the agent that wrote the code is weaker: say so in the score breakdown and subtract 10 points (« review not independent »).
- Read `shipper.md` and ship.
- Score with `serenity.md`.

No agent description names the issue or the role here, so end the message that finishes each role with the work item line of `write-spec` step 4: `Work item: <reference> (builder)` after building or reworking, `(reviewer)` after each review, `(shipper)` after shipping and scoring. Each line ties the work since the previous one to that issue and role.

Never skip the review or the gates because the roles share one agent.
