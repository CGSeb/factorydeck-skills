# Where the operations are read

Every factorydeck skill names its operations in **bold** (**Read an issue**, **Open a pull request**). Read each one from the file that holds it:

- **An issue operation** (**List the queue**, **Read an issue**, **List open issues of a label**, **Open blockers**, **Add a blocker**, **Create an issue**, **Edit an issue body**, **Comment on an issue**, **Move an issue's state**, **Hand an issue to the person**, **Close a delivered issue**, **List labels**, **Create a label**): from the tracker file, the path in `tracker.commands` of `docs/agents/factory.yml` (`docs/agents/tracker.md` by default).
- **Any other operation** (pull requests, CI, wiki, main branch protection): from the git host file, `repository.git_host_commands` (`docs/agents/git-host.md`).

When the tracker file exists, it is the only source of the issue operations, even if the git host file still has its `## Issues` section: an operation missing from it is not looked up in the git host file.

## A project set up before the tracker file

Without a `tracker` section in `factory.yml`, or without the file it names, read the issue operations from the `## Issues` section of the git host file, and run **Move an issue's labels** where a skill names **Move an issue's state**: it is the same command. Re-run `/setup-factory` to move them to the tracker file; nothing else changes.

## References

A skill writes `<reference>` for an issue's reference, as the tracker file says: `#12` on GitHub and GitLab. A pull request or merge request is not an issue: `#<pr>` on GitHub, `!<mr>` on GitLab stay the git host's.
