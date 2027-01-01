import { readFileSync } from "node:fs";
import { db } from "../src/db/client.ts";
import "../src/routes/items.ts";
import "../src/routes/loans.ts";
import "../src/routes/members.ts";
import "../src/routes/reservations.ts";
import { handle } from "../src/server/router.ts";

db.exec(readFileSync("src/db/schema.sql", "utf8"));

export function reset(): void {
  for (const table of ["sessions", "reservations", "loans", "items", "members"]) {
    db.exec(`DELETE FROM ${table}`);
  }
}

export function addMember(id: string, role: "member" | "keeper" = "member"): void {
  db.prepare("INSERT INTO members (id, name, email, role) VALUES (?, ?, ?, ?)").run(
    id,
    id,
    `${id}@example.com`,
    role,
  );
  db.prepare("INSERT INTO sessions VALUES (?, ?, '2999-01-01T00:00:00.000Z')").run(id, id);
}

export function addItem(id: string, name: string, kind = "device"): void {
  db.prepare("INSERT INTO items (id, name, kind, added_at) VALUES (?, ?, ?, ?)").run(
    id,
    name,
    kind,
    "2026-01-05T09:00:00.000Z",
  );
}

export async function call(as: string, method: string, path: string, body?: unknown) {
  const response = await handle(
    new Request(`http://localhost${path}`, {
      method,
      headers: { authorization: `Bearer ${as}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  const text = await response.text();
  return { status: response.status, body: text === "" ? null : JSON.parse(text) };
}
