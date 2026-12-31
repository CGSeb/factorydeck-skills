import { db, transaction } from "../db/client.ts";
import { now } from "../lib/dates.ts";
import { conflict, notFound } from "../server/errors.ts";
import { page, PAGE_SIZE } from "./pages.ts";

export type Member = {
  id: string;
  name: string;
  email: string;
  role: "member" | "keeper";
  team_id: string | null;
  deactivated_at: string | null;
};

export function getMember(id: string): Member {
  const member = db.prepare("SELECT * FROM members WHERE id = ?").get(id) as Member | undefined;
  if (!member) throw notFound("Member");
  return member;
}

export function listMembers(after: string) {
  const rows = db
    .prepare("SELECT * FROM members WHERE id > ? ORDER BY id LIMIT ?")
    .all(after, PAGE_SIZE + 1) as Member[];
  return page(rows, (member) => member.id);
}

export function deactivate(id: string): void {
  getMember(id);
  transaction(() => {
    db.prepare("UPDATE members SET deactivated_at = ? WHERE id = ?").run(now(), id);
    db.prepare("DELETE FROM sessions WHERE member_id = ?").run(id);
  });
}

export function reactivate(id: string): void {
  getMember(id);
  db.prepare("UPDATE members SET deactivated_at = NULL WHERE id = ?").run(id);
}

export function merge(keptId: string, duplicateId: string): void {
  if (keptId === duplicateId) throw conflict("Choose two different members.");
  getMember(keptId);
  getMember(duplicateId);
  transaction(() => {
    for (const table of ["loans", "reservations", "watches"]) {
      db.prepare(`UPDATE ${table} SET member_id = ? WHERE member_id = ?`).run(keptId, duplicateId);
    }
    db.prepare("DELETE FROM members WHERE id = ?").run(duplicateId);
  });
}

export function deleteMember(id: string): void {
  getMember(id);
  const lent = db.prepare("SELECT 1 FROM loans WHERE member_id = ? AND status = 'active'").get(id);
  if (lent) throw conflict("This member has a loan.");
  db.prepare("DELETE FROM members WHERE id = ?").run(id);
}
