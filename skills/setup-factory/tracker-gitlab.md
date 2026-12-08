# Issue tracker: GitLab

Issues for this project live on GitLab Issues. Every operation goes through the [GitLab CLI](https://gitlab.com/gitlab-org/cli), `glab`, run from inside the clone: it infers the project from `git remote`, and `glab api` fills `:id` with it. The factorydeck skills name the operations below in **bold**; run the command written here. `/setup-factory` wrote this file and checked each command against the installed `glab`; edit it when your setup differs.

- Tracker: GitLab Issues
- CLI: `glab`
- Project: `<group>/<project>`
- An issue's reference is `#<n>` (`!<n>` is a merge request, never an issue); `<n>` in the commands is the issue number, the reference without its `#`.
- A flow state (`issues.labels.<key>`) is a label of the issue; **Move an issue's state** moves it from the label `<from>` to the label `<to>`.

`glab` takes multi-line text as an argument, not a file: pass `"$(cat <file>)"`.

## Issues

- **List the queue**: `glab issue list --label "<spec>,<ready>" --output json`, then sort by title.
- **Read an issue**: `glab issue view <n> --output json`
- **List open issues of a label**: `glab issue list --label <label> --order updated_at --sort desc --per-page 100 --output json` (the 100 most recently updated)
- **Open blockers**: `glab api projects/:id/issues/<n>/links`, keeping the links whose `link_type` is `is_blocked_by` and whose `state` is `opened`. Blocking links need GitLab Premium or Ultimate; on the free tier there are none, and the spec's depends-on line is the only record of dependencies.
- **Add a blocker**: `glab issue note <n> --message "/blocked_by #<blocker>"` (a quick action; Premium or Ultimate). On the free tier, skip it: the issue description repeats the spec's depends-on line.
- **Create an issue**: `glab issue create --title "<title>" --label <label> --description "$(cat <file>)" --yes`
- **Edit an issue body**: `glab issue update <n> --description "$(cat <file>)"` (replaces the whole description: read it with **Read an issue** right before).
- **Comment on an issue**: `glab issue note <n> --message "$(cat <file>)"`
- **Move an issue's state**: `glab issue update <n> --unlabel <from> --label <to>`
- **Hand an issue to the person**: `glab issue update <n> --assignee <person>`
- **Close a delivered issue**: `glab issue note <n> --message "Delivered by !<mr>, merged into <base>." && glab issue close <n> && glab issue update <n> --unlabel <review>`
- **List labels**: `glab label list`
- **Create a label**: `glab label create --name <label> --description "<role>"`

A merge request description containing `Closes <reference>` closes issue `<n>` when it merges into the default branch.
