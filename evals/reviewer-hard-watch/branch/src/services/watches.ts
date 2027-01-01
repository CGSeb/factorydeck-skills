import { db } from "../db/client.ts";
import { now } from "../lib/dates.ts";
import { send } from "../lib/mail.ts";
import { conflict } from "../server/errors.ts";
import { getItem } from "./items.ts";

export function watch(memberId: string, itemId: string): void {
  const item = getItem(itemId);
  if (item.archived_at) throw conflict("This item is archived.");
  if (item.kind === "supply") throw conflict("Supplies cannot be watched.");
  const lent = db.prepare("SELECT 1 FROM loans WHERE item_id = ? AND status = 'active'").get(itemId);
  if (!lent) throw conflict("This item is available.");
  db.prepare("INSERT OR IGNORE INTO watches (item_id, member_id, created_at) VALUES (?, ?, ?)").run(
    itemId,
    memberId,
    now(),
  );
}

export function unwatch(memberId: string, itemId: string): void {
  getItem(itemId);
  db.prepare("DELETE FROM watches WHERE item_id = ? AND member_id = ?").run(itemId, memberId);
}

export function tellWatchers(itemId: string): void {
  const { name } = getItem(itemId);
  const watchers = db
    .prepare(
      `SELECT m.email FROM watches w JOIN members m ON m.id = w.member_id
       WHERE w.item_id = ? AND m.deactivated_at IS NULL ORDER BY w.created_at`,
    )
    .all(itemId) as { email: string }[];
  for (const { email } of watchers) {
    send({
      to: email,
      subject: `${name} is back`,
      text: `${name} was returned. You can borrow it now.`,
    });
  }
  db.prepare("DELETE FROM watches WHERE item_id = ?").run(itemId);
}
