# Issue tracker: Jira

Issues for this repository live in Jira Cloud, its code on GitHub or GitLab. Every operation is a `curl` call to Jira's REST API v3 with Basic authentication from the shell environment. The factorydeck skills name the operations below in **bold**; run the call written here. `/setup-factory` wrote this file and checked each request against the site; edit it when your setup differs. Jira Data Center and Server are not supported.

- Tracker: Jira Cloud
- Site: `<site>` (`tracker.site`, `https://<name>.atlassian.net`, without a trailing `/`)
- Credentials: the environment variables `JIRA_EMAIL` and `JIRA_API_TOKEN`. Never print them, write them to a file or run `curl` with `-v` or `--trace`.
- Jira project: `<team>` (`tracker.team`, a project key such as `ABC`)
- Issue type: `<issue_type>` (`tracker.issue_type`, `Task` when absent), id `<issue_type_id>`; **Create an issue** sends the id, since a site in another language names the type otherwise (`Tâche`). Specs and bugs use the same type, the bug kind is the label `bugs.label`.
- Label filter: `<label>` (`tracker.label`, optional, a Jira label without spaces). When set, **List the queue** and **List open issues of a label** keep only the tickets with that label; **Create an issue** adds it. Names (statuses, issue types, labels) are compared exactly, as Jira shows them.
- An issue's reference is its key in capitals, `ABC-123`; `<n>` in the calls is the key. Branch names use it in lower case (`feat/abc-123-<name>`).
- A flow state (`issues.labels.<key>`) is a **status** of the project: `issues.labels.ready`, `working`, `needs_spec`, `review` and `blocked` are status names, as Jira shows them (in the site's language). A ticket « carries » a flow label when its status is the status that key names. **Read an issue** returns the status name and its category (`statusCategory.key`) beside the labels, so every skill that checks a flow label works unchanged. The spec and bug kinds stay Jira labels (`issues.labels.spec`, `bugs.label`).
- Status ids: <status ids> (one `<name>` `<id>` pair per flow state, from `GET /project/<team>/statuses`). JQL matches a status only by its English name or its id, never by a translated name (`status = "À faire"` finds nothing on a French site), so every JQL below names a status by its id from this line. Answers (`fields.status.name`, a transition's `to.name`) carry the names, compared with `issues.labels`.
- A ticket is **open** while its status category is not `done`, and closed otherwise.
- A ticket's description and comments are Atlassian Document Format; see « Bodies » below.

Every call is this command; `<file>` holds the JSON request (leave out `--data` for a `GET`), and no operation uses `jq`: the agent reads the fields named below in the JSON answer. `--fail-with-body` needs curl 7.76 or later.

```bash
curl -sS --max-time 10 --fail-with-body -u "$JIRA_EMAIL:$JIRA_API_TOKEN" -H "Content-Type: application/json" -X <METHOD> "<site>/rest/api/3/<path>" --data @<file>
```

A call that fails (refused credentials, `404`, `429`, `400` with Jira's `errorMessages` or `errors`, no answer within 10 seconds) stops that issue: name the operation and Jira's message. A `429` is not retried within the run.

JQL values (project key and label names) are written in double quotes, status ids without quotes, with `\` and `"` escaped by a `\`.

## Issues

- **List the queue**: `POST /search/jql`, sent from a file; follow `nextPageToken` until the answer has none (every page).
  ```json
  {"jql":"project = \"<team>\" AND status = <ready id> AND labels = \"<spec>\" ORDER BY created ASC","fields":["summary","created"],"maxResults":100,"nextPageToken":"<token, from the second page on>"}
  ```
  With `<label>` set, add `AND labels = "<label>"` before `ORDER BY`. Read `issues[]`: `key`, `fields.summary`, `fields.created`, and `nextPageToken`.
- **Read an issue**: `GET /issue/<n>?fields=summary,description,labels,status,issuelinks,created`. Read `key`, `fields.summary`, `fields.description` (an ADF document, read as Markdown by the mapping below; `null` is an empty body), `fields.labels`, `fields.status.name` and `fields.status.statusCategory.key`.
- **List open issues of a label**: `POST /search/jql`, one page of 100 (the 100 most recently updated).
  ```json
  {"jql":"project = \"<team>\" AND labels = \"<label>\" AND statusCategory != Done ORDER BY updated DESC","fields":["summary","description"],"maxResults":100}
  ```
  With `tracker.label` set, add `AND labels = "<tracker.label>"`. When `<label>` is the value of a flow-state key of `issues.labels` (`ready`, `working`, `needs_spec`, `review`, `blocked`), use `status = <id>`, that status's id from « Status ids », in place of `labels = "<label>"`: « the open issues with the `<working>` label » are the open tickets in that status.
- **Open blockers**: `GET /issue/<n>?fields=issuelinks`. Return the `inwardIssue.key` of each of `fields.issuelinks[]` whose `type.name` is `Blocks`, that carries an `inwardIssue` (this ticket « is blocked by » it) and whose `inwardIssue.fields.status.statusCategory.key` is not `done`.
- **Add a blocker**: `POST /issueLink`; Jira answers `201`. This route does not need the « Linked Issues » field on the edit screen, unlike `PUT /issue` with `update.issuelinks`. Afterwards Jira shows « is blocked by `<blocker>` » on the ticket and **Open blockers** returns the blocker while it is open.
  ```json
  {"type":{"name":"Blocks"},"inwardIssue":{"key":"<blocker>"},"outwardIssue":{"key":"<n>"}}
  ```
- **Create an issue**: `POST /issue`, after `adf-check.sh` on the file. Read `key`: the new ticket's reference.
  ```json
  {"fields":{"project":{"key":"<team>"},"issuetype":{"id":"<issue_type_id>"},"summary":"<title>","labels":["<kind label>"],"description":{"type":"doc","version":1,"content":[]}}}
  ```
  `labels` also holds `<label>` when set; `description` is the spec converted to ADF.
- **Edit an issue body**: `PUT /issue/<n>`, after `adf-check.sh --keep <the answer of Read an issue> <file>`. Change the ADF just read with **Read an issue**, not a Markdown copy: see « Bodies ».
  ```json
  {"fields":{"description":{"type":"doc","version":1,"content":[]}}}
  ```
- **Comment on an issue**: `POST /issue/<n>/comment`, after `adf-check.sh` on the file.
  ```json
  {"body":{"type":"doc","version":1,"content":[]}}
  ```
- **Move an issue's state**: `GET /issue/<n>/transitions`, read `transitions[]` (`id`, `to.name`); pick the first transition, in Jira's order, whose `to.name` is the status that `issues.labels.<to>` names, then `POST /issue/<n>/transitions` with `{"transition":{"id":"<id>"}}`. `<from>` is not read. A ticket already in the target status is not moved and the operation succeeds. With no such transition, stop with « Jira has no transition of `<n>` from `<current>` to `<target>`: a workflow admin can let every status move to `<target>`. »
- **Hand an issue to the person**: `PUT /issue/<n>/assignee` with `{"accountId":"<id>"}`, the account of `tracker.hand_work_to`: `"@me"` is the `accountId` of `GET /myself`; an e-mail is the result of `GET /user/search?query=<email>` whose `emailAddress` equals it, or the only result when Jira hides e-mail addresses. Without `tracker.hand_work_to`, or when the search gives no such account (none, or several with hidden addresses), leave the ticket unassigned and say so once per run.
- **Close a delivered issue**: **Comment on an issue** with « Delivered by #<pr>, merged into <base>. » (`!<mr>` on GitLab), and move nothing when the status category is already `done`. Otherwise read `GET /issue/<n>/transitions` and take the transition whose `to.name` is `tracker.done` when set, else the first listed transition whose `to.statusCategory.key` is `done`, then `POST /issue/<n>/transitions`. With no such transition the ticket stays open, the comment is still posted, and say « No transition of `<n>` leads to `<tracker.done>`: the ticket stays open. Add the transition to its workflow; FactoryDeck, when the project uses it, tries again after each collection. » (« a done status » in place of `<tracker.done>` when it is not set), without failing.
- **List labels**: `GET /label?maxResults=1000` (Jira labels are site-wide). Read `values[]`, one page of 1,000.
- **Create a label**: sends nothing; say « Jira creates the label `<name>` the first time a ticket carries it. » Jira has no API that creates a label.

A pull request body containing `Closes <reference>` (`Closes ABC-123`) does not close a Jira ticket: build-feature and fix-bug run **Close a delivered issue** after each merge. Jira automation rules triggered by GitHub or GitLab events (the « Jira Cloud for GitHub » or GitLab integration's development triggers) should not move this project's tickets: the branch names and `Closes` lines would trigger them against the skills.

## Bodies

A ticket's description and comments are ADF documents: `{"type":"doc","version":1,"content":[…]}`. [adf-template.json](adf-template.json) is the spec skeleton with the default `specs.format` headings. The skills write Markdown and convert it with this mapping, both ways:

| Markdown | ADF |
| --- | --- |
| `##` heading (and the other levels) | `heading` with `attrs.level` 2 (and 1 to 6) |
| paragraph | `paragraph` |
| `- ` item | `bulletList` of `listItem` |
| `1. ` item | `orderedList` of `listItem` |
| `- [ ]` and `- [x]` | `taskList` of `taskItem`, `attrs.state` `TODO` and `DONE` |
| fenced code | `codeBlock` (with `attrs.language`) |
| `` `code` `` | `text` with the `code` mark |
| `**bold**` | `text` with the `strong` mark |
| `*em*` | `text` with the `em` mark |
| `[text](url)` | `text` with the `link` mark, `attrs.href` |
| line break | `hardBreak` |
| `---` | `rule` |

- `taskList` and `taskItem` carry a non-empty `attrs.localId`, unique in the document, short and never reused from another ticket (`l1`… for task lists, `c1`, `c2`… for criteria). A `taskItem`'s content is inline (`text`, `hardBreak`) only.
- On Jira, the `- [ ]` and `- [x]` lines the skills name are these `taskItem`s. A worker ticks a criterion by setting its `state` to `DONE`; « every criterion ticked » means no `taskItem` of the description is `TODO`.
- Reading a ticket applies the mapping to its ADF. A node outside the mapping (a table, a panel, media) reads as `[<type> not shown]` on its own line; an `inlineCard` reads as its `attrs.url`, or as the key when the url is `<site>/browse/<KEY>` (Jira turns a key typed in its editor into such a card, so a `Depends on:` line edited in Jira still reads as keys); a `mention` reads as its `attrs.text`.
- An edit (**Edit an issue body**) changes the ADF it just read, only the nodes it means to (a `taskItem`'s `state`, an added or replaced paragraph, list or section), and keeps every other node as read, node types outside the mapping included. A new `taskItem` or `taskList` gets a `localId` no other node of the document has.
- Every request that carries ADF is checked first with `sh <skills>/setup-factory/adf-check.sh <request file>` (it prints `ok: <n> documents, <t> tasks, <d> done`, or `invalid: <reason> at <path>`): send nothing when it exits non-zero, fix the file and check again. On an edit, pass `--keep <the answer of Read an issue>` so that node types and marks outside the mapping that the description already held are accepted; a new body or a comment uses only the mapping's types. Run on an answer of **Read an issue**, it counts the tickets' tasks and done tasks.
- A description or comment Jira refuses as too long stops the operation with Jira's message; `write-spec` then proposes a split.
