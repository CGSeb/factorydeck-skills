# Issue tracker: Linear

Issues for this repository live in Linear, its code on GitHub or GitLab. Every operation is a `curl` call to Linear's GraphQL API with the key in `LINEAR_API_KEY`, read only from the shell environment. The factorydeck skills name the operations below in **bold**; run the call written here. `/setup-factory` wrote this file and checked each query against the API; edit it when your setup differs.

- Tracker: Linear (`https://api.linear.app/graphql`)
- Key: the environment variable `LINEAR_API_KEY`. Never print it, write it to a file or run `curl` with `-v` or `--trace`.
- Team: `<team>` (`tracker.team`, a team key such as `ENG`)
- Filters: `<project>` (`tracker.project`, a Linear project name) and `<label>` (`tracker.label`, an issue label name), both optional. When set, **List the queue** and **List open issues of a label** keep only the tickets of that project, and only those with that label; **Create an issue** puts the ticket in that project and adds that label. Names are compared exactly, as Linear shows them.
- An issue's reference is its key in capitals, `ENG-123`; `<n>` in the calls is the key (Linear accepts it wherever it names an issue). Branch names use it in lower case (`feat/eng-123-<name>`).
- A flow state (`issues.labels.<key>`) is a **workflow status** of the team: `issues.labels.ready`, `working`, `needs_spec`, `review` and `blocked` are status names. A ticket « carries » a flow label when its status is the status that key names. **Read an issue** returns the status name and type beside the labels, so every skill that checks a flow label works unchanged. The spec and bug kinds stay Linear issue labels (`issues.labels.spec`, `bugs.label`).
- A ticket is **open** while its status type is not `completed`, `canceled` or `duplicate`, and closed otherwise.
- A ticket's body is its Markdown description; acceptance criteria stay `- [ ]` lines. A key in a `Depends on:` line is read whether Linear returns it as plain text or as a Markdown link; the skills always write plain keys.

Every call is this command, with the JSON of the operation in `<file>`; no operation uses `jq`, the agent reads the fields named below in the JSON answer:

```bash
curl -sS https://api.linear.app/graphql -H "Authorization: $LINEAR_API_KEY" -H "Content-Type: application/json" --data @<file>
```

A call that fails (refused key, rate limit, no answer, an `errors` field in the answer) stops that issue: name the operation and Linear's message.

Lookups some operations start with (not operations of their own):

- A **team id**: `{"query":"query($key:String!){teams(filter:{key:{eq:$key}}){nodes{id}}}","variables":{"key":"<team>"}}`, read `data.teams.nodes[0].id`.
- A **status id**: `{"query":"query($key:String!){teams(filter:{key:{eq:$key}}){nodes{states{nodes{id name type position}}}}}","variables":{"key":"<team>"}}`, read the status of that exact name in `data.teams.nodes[0].states.nodes`.
- A **label id**: the `id` of the label of that exact name returned by **List labels**.
- A **project id**: `{"query":"query($name:String!){projects(filter:{name:{eq:$name}}){nodes{id}}}","variables":{"name":"<project>"}}`, read `data.projects.nodes[0].id`.
- A **user id**: `{"query":"{viewer{id}}"}` for `"@me"`, read `data.viewer.id`; for an e-mail, `{"query":"query($email:String!){users(filter:{email:{eq:$email}}){nodes{id}}}","variables":{"email":"<person>"}}`, read `data.users.nodes[0].id`.

## Issues

- **List the queue**: lists the tickets of the team in the status `<ready>` with the label `<spec>` (add `{"project":{"name":{"eq":"<project>"}}}` and `{"labels":{"name":{"eq":"<label>"}}}` to the `and` list when those filters are set), then sorts them by `createdAt`, oldest first. Follow `pageInfo.endCursor` as `after` while `pageInfo.hasNextPage` is true (every page).
  ```json
  {"query":"query($after:String){issues(first:100,after:$after,filter:{and:[{team:{key:{eq:\"<team>\"}}},{state:{name:{eq:\"<ready>\"}}},{labels:{name:{eq:\"<spec>\"}}}]}){nodes{identifier title createdAt}pageInfo{hasNextPage endCursor}}}","variables":{"after":null}}
  ```
  Read `data.issues.nodes[]`: `identifier`, `title`, `createdAt`.
- **Read an issue**:
  ```json
  {"query":"query($id:String!){issue(id:$id){identifier title description createdAt state{name type} labels{nodes{name}} assignee{name} team{key}}}","variables":{"id":"<n>"}}
  ```
  Read `data.issue`: `identifier`, `title`, `description` (the body), `state.name` and `state.type`, `labels.nodes[].name`. The ticket is open or closed by its `state.type`.
- **List open issues of a label**: the 100 most recently updated tickets of the team that are open and carry `<label>`; add the project and label filters of the header when set. When `<label>` is the value of a flow-state key of `issues.labels` (`ready`, `working`, `needs_spec`, `review`, `blocked`), filter on the status instead: `{"state":{"name":{"eq":"<label>"}}}` in place of the labels filter.
  ```json
  {"query":"{issues(first:100,orderBy:updatedAt,filter:{and:[{team:{key:{eq:\"<team>\"}}},{labels:{name:{eq:\"<label>\"}}},{state:{type:{nin:[\"completed\",\"canceled\",\"duplicate\"]}}}]}){nodes{identifier title description}}}"}
  ```
- **Open blockers**: the keys of the tickets that block `<n>` and are still open.
  ```json
  {"query":"query($id:String!){issue(id:$id){inverseRelations{nodes{type issue{identifier state{type}}}}}}","variables":{"id":"<n>"}}
  ```
  Keep the entries of `data.issue.inverseRelations.nodes` whose `type` is `blocks` and whose `issue.state.type` is not `completed`, `canceled` or `duplicate`; return their `issue.identifier`.
- **Add a blocker**: makes `<blocker>` block `<n>`.
  ```json
  {"query":"mutation($blocker:String!,$id:String!){issueRelationCreate(input:{issueId:$blocker,relatedIssueId:$id,type:blocks}){success}}","variables":{"blocker":"<blocker>","id":"<n>"}}
  ```
- **Create an issue**: look up the team id, the id of each label (the kind label, and `<label>` when set) and, when set, the project id; the new ticket starts in the team's default status.
  ```json
  {"query":"mutation($input:IssueCreateInput!){issueCreate(input:$input){success issue{identifier url}}}","variables":{"input":{"teamId":"<team id>","title":"<title>","description":"<the file's text>","labelIds":["<label id>"],"projectId":"<project id>"}}}
  ```
  Leave `projectId` out when no project is set. Read `data.issueCreate.issue.identifier`: the new ticket's reference.
- **Edit an issue body**: replaces the whole description: read it with **Read an issue** right before.
  ```json
  {"query":"mutation($id:String!,$description:String!){issueUpdate(id:$id,input:{description:$description}){success}}","variables":{"id":"<n>","description":"<the file's text>"}}
  ```
- **Comment on an issue**:
  ```json
  {"query":"mutation($id:String!,$body:String!){commentCreate(input:{issueId:$id,body:$body}){success}}","variables":{"id":"<n>","body":"<the file's text>"}}
  ```
- **Move an issue's state**: sets the status to the one that `issues.labels.<to>` names, by its status id; `<from>` is not read. A ticket already in that status is not moved and the operation succeeds.
  ```json
  {"query":"mutation($id:String!,$stateId:String!){issueUpdate(id:$id,input:{stateId:$stateId}){success}}","variables":{"id":"<n>","stateId":"<status id of <to>>"}}
  ```
- **Hand an issue to the person**: `<person>` is `tracker.hand_work_to`: `"@me"` or an e-mail, looked up as a user id. Without it, or with an e-mail no Linear user has, leave the ticket unassigned and say so once per run.
  ```json
  {"query":"mutation($id:String!,$assigneeId:String!){issueUpdate(id:$id,input:{assigneeId:$assigneeId}){success}}","variables":{"id":"<n>","assigneeId":"<user id>"}}
  ```
- **Close a delivered issue**: **Comment on an issue** with « Delivered by #<pr>, merged into <base>. » (`!<mr>` on GitLab), then, unless the ticket is already `completed`, `canceled` or `duplicate`, **Move an issue's state** to `tracker.done` when set, else to the team's first completed status: its status of type `completed` with the lowest `position` (from the status lookup).
- **List labels**: the labels of the team and of the workspace.
  ```json
  {"query":"{issueLabels(first:250){nodes{id name team{key}}}}"}
  ```
  Read `data.issueLabels.nodes[]`: `id`, `name`, and `team.key` (absent for a workspace label). Keep those with no `team` or the team `<team>`.
- **Create a label**: a team label, with the team id.
  ```json
  {"query":"mutation($input:IssueLabelCreateInput!){issueLabelCreate(input:$input){success issueLabel{id name}}}","variables":{"input":{"name":"<label>","description":"<role>","teamId":"<team id>"}}}
  ```

A pull request body containing `Closes <reference>` (`Closes ENG-123`) links the pull request to the ticket. Turn off the pull request status automations of Linear's GitHub or GitLab integration for the team: the branch names and `Closes` lines would trigger them, and they would move tickets against the skills.
