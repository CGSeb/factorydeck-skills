# Factory notes

What agents must know about this repository that `docs/agents/factory.yml` cannot say in one value. The factorydeck skills read each section below by its heading; keep the headings, and write « None. » under one with nothing to say.

## Checks

<Anything a builder must know to run the checks and prove its work: narrower commands, a service to stub, how to reach the app, a limit of the machine and its workaround.>

## Commits

<The full commit convention, with an example for each kind of change (feature, fix, test, docs).>

## Product context

<For each source of `specs.product_context` that is not a file of the repository: how an agent reads it (**Read a wiki page** for a page of the git host's wiki, read where it is, or the connector, CLI or fetch tool that opens an external page), and what to do when it cannot (the copy in the repository to read instead, or « write it in `unread_context` »).>

## Main branch protection

<Why the main branch is or is not protected, and what to turn on when that changes.>

## Reviewer rules

<Project rules a reviewer must check that no tool enforces, one bullet each.>

## Serenity rules

<This project's changes to the serenity score that decides which pull requests merge without a person: a table `| Id | Signal | Points |` that changes a default rule, turns it `off` or adds one. The ids and the format are in `docs/configuration.md` and `skills/build-feature/serenity.md` of the factorydeck-skills plugin.>
