# Synthetic lending app shared by the check-spec cases. Sourced by each fixture.sh.
set -eu
mkdir -p docs/agents docs/specs src/ui
cat > AGENTS.md <<'EOF'
# Lendery
A small web app where a team lends its equipment. TypeScript, one HTTP server, one SQLite database, a React UI.
EOF
cat > docs/agents/factory.yml <<'EOF'
version: 2
repository:
  git_host: github
  git_host_commands: docs/agents/git-host.md
  main_branch: main
  merge_method: squash
tracker:
  kind: github
  commands: docs/agents/tracker.md
agents:
  used: [claude-code]
  instructions_file: AGENTS.md
  skills_folder: .agents/skills/
  models:
    spec_check: session-default
    worker: session-default
    reviewer: session-default
    shipper: session-default
people:
  language: English
  hand_work_to: "@me"
checks:
  command: "npm run check"
  verification_skill: none
  services:
    check: none
    start: none
    manual_start: none
    stack: none
specs:
  location: repository
  folder: docs/specs/
  file_name: NNN-short-name.md
  product_context: none
  format:
    status_line: "Status:"
    status_values:
      draft: draft
      ready: ready
      done: done
    depends_on_line: "Depends on:"
    checked_line: "Checked:"
    sections:
      user_goal: "## User goal"
      criteria: "## Acceptance criteria"
      rules: "## Rules"
      proof: "## Expected proof"
      out_of_scope: "## Out of scope"
issues:
  title: "NNN · Name"
  dependencies: depends-on-line
  labels:
    spec: spec
    ready: agent:ready
    working: agent:working
    needs_spec: agent:needs-spec
    review: agent:review
    blocked: agent:blocked
build:
  parallel_workers: 1
  review_rounds: 2
  branch_name: "feat/NNN-short-name"
  commit_convention: none
  pull_request_title: "<Subject>"
  code_comments: directives-only
  auto_merge: false
  serenity_threshold: 80
  main_branch_protection: true
protected_paths:
  - AGENTS.md
  - docs/agents/
EOF
printf '# Factory notes\n\nNothing specific to this project.\n' > docs/agents/factory-notes.md
printf '# Git host\n\nGitHub, with the gh CLI.\n' > docs/agents/git-host.md
printf '# Tracker\n\nGitHub issues, with the gh CLI.\n' > docs/agents/tracker.md
cat > docs/specs/001-items.md <<'EOF'
Status: done
Depends on: none

# 001 · Items

## User goal
A member sees the equipment the team owns.

## Acceptance criteria
- [x] The Items page lists every item, by name in ascending order, with the date it was added.
- [x] `GET /api/items` answers `{ "data": Item[], "next": string | null }`, 100 items at most per page.

## Out of scope
Editing an item.
EOF
cat > docs/specs/002-loans.md <<'EOF'
Status: done
Depends on: 001

# 002 · Loans

## User goal
A member records that somebody borrowed an item.

## Acceptance criteria
- [x] A loan has an item, a borrower and an optional due date.
- [x] A loan is active, then either returned or lost.

## Out of scope
Reminders.
EOF
cat > src/schema.sql <<'EOF'
CREATE TABLE items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  added_at TEXT NOT NULL
);

CREATE TABLE loans (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  borrower TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'returned', 'lost')),
  borrowed_at TEXT NOT NULL,
  due_at TEXT,
  returned_at TEXT
);
EOF
cat > src/http.ts <<'EOF'
export type Handler = (request: Request) => Promise<Response>;

export function fail(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

export function route(method: string, handler: Handler): Handler {
  return async (request) => {
    if (request.headers.get("authorization") === null) {
      return fail(401, "unauthenticated", "Sign in first.");
    }
    if (request.method !== method) {
      return fail(405, "method_not_allowed", "Method not allowed.");
    }
    try {
      return await handler(request);
    } catch {
      return fail(503, "unavailable", "Try again in a moment.");
    }
  };
}

export function list<T>(data: T[], next: string | null): Response {
  return Response.json({ data, next });
}
EOF
cat > src/items.ts <<'EOF'
import { db } from "./db.ts";
import { list, route } from "./http.ts";

const PAGE_SIZE = 100;

export const getItems = route("GET", async (request) => {
  const after = new URL(request.url).searchParams.get("after") ?? "";
  const rows = db
    .prepare("SELECT * FROM items WHERE name > ? ORDER BY name LIMIT ?")
    .all(after, PAGE_SIZE + 1);
  const page = rows.slice(0, PAGE_SIZE);
  return list(page, rows.length > PAGE_SIZE ? page[page.length - 1].name : null);
});
EOF
cat > src/db.ts <<'EOF'
import { DatabaseSync } from "node:sqlite";

export const db = new DatabaseSync(process.env.LENDERY_DB ?? "lendery.db");
EOF
cat > src/ui/format.ts <<'EOF'
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}
EOF
cat > src/ui/ItemsPage.tsx <<'EOF'
import { formatDate } from "./format.ts";

type Item = { id: string; name: string; added_at: string };

export function ItemsPage({ items }: { items: Item[] }) {
  return (
    <main>
      <h1>Items</h1>
      {items.length === 0 ? (
        <p className="empty">No items yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Added</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{formatDate(item.added_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
EOF
