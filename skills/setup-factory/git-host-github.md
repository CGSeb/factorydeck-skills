# Git host: GitHub

Issues, pull requests and CI for this repository live on GitHub. Every operation goes through the [GitHub CLI](https://cli.github.com/), `gh`, run from inside the clone: it infers the repository from `git remote`. The factorydeck skills name the operations below in **bold**; run the command written here. `/setup-factory` wrote this file and checked each command against the installed `gh`; edit it when your setup differs.

- CLI: `gh`
- Repository: `<owner>/<repo>`
- A change request is a **pull request**, numbered in the same space as issues.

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
- **Move an issue's labels**: `gh issue edit <n> --remove-label <from> --add-label <to>`
- **Hand an issue to the person**: `gh issue edit <n> --add-assignee <person>`
- **Close a delivered issue**: `gh issue close <n> --reason completed --comment "Delivered by #<pr>, merged into <base>." && gh issue edit <n> --remove-label <review>`
- **List labels**: `gh label list --limit 200`
- **Create a label**: `gh label create <label> --description "<role>"`

## Pull requests

- **Open a pull request**: `gh pr create --base <main> --head <branch> --title "<title>" --body-file <file>`
- **Update a pull request's body**: `gh pr edit <pr> --body-file <file>`
- **Merged pull requests of a branch**: `gh pr list --head <branch> --state merged --json number --jq length`
- **Pull request facts**: `gh pr view <pr> --json state,isDraft,baseRefName,headRefName,headRefOid,mergeable,statusCheckRollup,files,closingIssuesReferences`. Passing check conclusions: `SUCCESS`, `NEUTRAL`, `SKIPPED`. `mergeable: CONFLICTING` means a conflict with the base: GitHub runs no CI on it.
- **Commits behind main**: `gh api repos/<owner>/<repo>/compare/<main>...<head sha> --jq .behind_by`
- **Pull request diff**: `gh pr diff <pr>`
- **Read pull request comments**: `gh pr view <pr> --comments`
- **Comment on a pull request**: `gh pr comment <pr> --body-file <file>`
- **Merge a pull request**: `gh pr merge <pr> --squash --delete-branch --subject "<title>" --match-head-commit <head sha>` (`--merge` or `--rebase` for the other merge methods). GitHub refuses it if the branch moved since `<head sha>`.
- **Arm auto-merge**: `gh pr merge <pr> --auto --squash --delete-branch --subject "<title>" --match-head-commit <head sha>` (`--merge` or `--rebase` for the other merge methods). GitHub merges it once the required checks pass on an up-to-date head. It needs **Allow auto-merge**, and a protected main branch with required checks: without them it merges at once, before CI.
- **Disarm auto-merge**: `gh pr merge <pr> --disable-auto`
- **Hand a pull request to the person**: `gh pr edit <pr> --add-assignee <person>`. GitHub does not let an author request its own review; the person finds it under « Assigned to you ».

A pull request body containing `Closes #<n>` closes issue `<n>` when it merges.

## CI

- **Watch CI**: `gh pr checks <pr> --watch`. « no checks reported » means no CI ran.
- **Failed CI log**: `gh run view <run id> --log-failed` (the run id is in the failing check's link).

## Wiki

- **Read a wiki page**: read `https://raw.githubusercontent.com/wiki/<owner>/<repo>/<Page>.md` with `curl -fsSL` or the agent's fetch tool, where `<Page>` ends the page URL (`https://github.com/<owner>/<repo>/wiki/<Page>`). It reads the page where it is, nothing is copied. GitHub has no wiki API: this works for a public wiki only; a private wiki's pages are read as external pages, with the agent's own fetch tool or connector, or not at all.

## Main branch protection

- **Protect the main branch**: `gh api -X PUT repos/<owner>/<repo>/branches/<main>/protection --input <file>` with `{"required_status_checks": {"strict": true, "contexts": [<check names>]}, "enforce_admins": false, "required_pull_request_reviews": null, "restrictions": null}`. Needs admin rights; private repositories need a paid plan.
- **Allow auto-merge**: `gh api -X PATCH repos/<owner>/<repo> -F allow_auto_merge=true`. Needs admin rights.
