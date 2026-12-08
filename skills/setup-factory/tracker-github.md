# Issue tracker: GitHub

Issues for this repository live on GitHub Issues. Every operation goes through the [GitHub CLI](https://cli.github.com/), `gh`, run from inside the clone: it infers the repository from `git remote`. The factorydeck skills name the operations below in **bold**; run the command written here. `/setup-factory` wrote this file and checked each command against the installed `gh`; edit it when your setup differs.

- Tracker: GitHub Issues
- CLI: `gh`
- Repository: `<owner>/<repo>`
- An issue's reference is `#<n>`; `<n>` in the commands is the issue number, the reference without its `#`.
- A flow state (`issues.labels.<key>`) is a label of the issue; **Move an issue's state** moves it from the label `<from>` to the label `<to>`.

Pass multi-line text as a file (`--body-file <file>`); with a Windows `gh.exe` under WSL, convert the path with `wslpath -w` first.

## Issues

- **List the queue**: `gh issue list --label <spec> --label <ready> --state open --json number,title --jq 'sort_by(.title)'`
- **Read an issue**: `gh issue view <n> --json number,title,body,labels,state`
- **List open issues of a label**: `gh issue list --label <label> --state open --limit 100 --search "sort:updated-desc" --json number,title,body` (the 100 most recently updated)
- **Open blockers**: `gh api repos/<owner>/<repo>/issues/<n>/dependencies/blocked_by --jq '[.[] | select(.state == "open") | .number]'`
- **Add a blocker**: `gh api -X POST repos/<owner>/<repo>/issues/<n>/dependencies/blocked_by -F issue_id=<id>`, where `<id>` is the blocker's database id: `gh api repos/<owner>/<repo>/issues/<blocker> --jq .id`, not its number.
- **Create an issue**: `gh issue create --title "<title>" --label <label> --body-file <file>`
- **Edit an issue body**: `gh issue edit <n> --body-file <file>` (replaces the whole body: read it with **Read an issue** right before).
- **Comment on an issue**: `gh issue comment <n> --body-file <file>`
- **Move an issue's state**: `gh issue edit <n> --remove-label <from> --add-label <to>`
- **Hand an issue to the person**: `gh issue edit <n> --add-assignee <person>`
- **Close a delivered issue**: `gh issue close <n> --reason completed --comment "Delivered by #<pr>, merged into <base>." && gh issue edit <n> --remove-label <review>`
- **List labels**: `gh label list --limit 200`
- **Create a label**: `gh label create <label> --description "<role>"`

A pull request body containing `Closes <reference>` closes issue `<n>` when it merges.
