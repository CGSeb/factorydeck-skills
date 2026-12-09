# Git host: GitHub

Pull requests and CI for this repository live on GitHub; its issues live in the tracker file named by `tracker.commands` of `factory.yml` (`docs/agents/tracker.md`). Every operation goes through the [GitHub CLI](https://cli.github.com/), `gh`, run from inside the clone: it infers the repository from `git remote`. The factorydeck skills name the operations below in **bold**; run the command written here. `/setup-factory` wrote this file and checked each command against the installed `gh`; edit it when your setup differs.

- CLI: `gh`
- Repository: `<owner>/<repo>`
- A change request is a **pull request**, numbered in the same space as issues.

Pass multi-line text as a file (`--body-file <file>`); with a Windows `gh.exe` under WSL, convert the path with `wslpath -w` first.

If the CLI named above is a Windows `gh.exe` and the machine running the commands has none (a runner on native Linux), run the same commands with `gh`.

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

## CI

- **Watch CI**: `gh pr checks <pr> --watch`. « no checks reported » means no CI ran.
- **Failed CI log**: `gh run view <run id> --log-failed` (the run id is in the failing check's link).

## Wiki

- **Read a wiki page**: read `https://raw.githubusercontent.com/wiki/<owner>/<repo>/<Page>.md` with `curl -fsSL` or the agent's fetch tool, where `<Page>` ends the page URL (`https://github.com/<owner>/<repo>/wiki/<Page>`). It reads the page where it is, nothing is copied. GitHub has no wiki API: this works for a public wiki only; a private wiki's pages are read as external pages, with the agent's own fetch tool or connector, or not at all.

## Main branch protection

- **Protect the main branch**: `gh api -X PUT repos/<owner>/<repo>/branches/<main>/protection --input <file>` with `{"required_status_checks": {"strict": true, "contexts": [<check names>]}, "enforce_admins": false, "required_pull_request_reviews": null, "restrictions": null}`. Needs admin rights; private repositories need a paid plan.
- **Allow auto-merge**: `gh api -X PATCH repos/<owner>/<repo> -F allow_auto_merge=true`. Needs admin rights.
