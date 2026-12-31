import { db, newId } from "../db/client.ts";
import { now } from "../lib/dates.ts";
import { clean } from "../lib/text.ts";
import { conflict, invalid, notFound } from "../server/errors.ts";
import { page, PAGE_SIZE } from "./pages.ts";

export type Item = {
  id: string;
  name: string;
  kind: "device" | "book" | "key" | "supply";
  serial: string | null;
  added_at: string;
  archived_at: string | null;
};

const KINDS = ["device", "book", "key", "supply"];

export function getItem(id: string): Item {
  const item = db.prepare("SELECT * FROM items WHERE id = ?").get(id) as Item | undefined;
  if (!item) throw notFound("Item");
  return item;
}

export function listItems(after: string, search: string) {
  if (search.length > 100) throw invalid("The search is longer than 100 characters.");
  const pattern = `%${clean(search).replace(/[%_]/g, "\\$&")}%`;
  const rows = db
    .prepare(
      `SELECT * FROM items WHERE archived_at IS NULL AND id > ? AND name LIKE ? ESCAPE '\\'
       ORDER BY id LIMIT ?`,
    )
    .all(after, pattern, PAGE_SIZE + 1) as Item[];
  return page(rows, (item) => item.id);
}

export function createItem(body: unknown): Item {
  const { name, kind, serial } = (body ?? {}) as Partial<Item>;
  if (typeof name !== "string" || clean(name) === "") throw invalid("Give the item a name.");
  if (clean(name).length > 120) throw invalid("The name is longer than 120 characters.");
  if (!KINDS.includes(kind as string)) throw invalid("Unknown kind.");
  const id = newId();
  db.prepare("INSERT INTO items (id, name, kind, serial, added_at) VALUES (?, ?, ?, ?, ?)").run(
    id,
    clean(name),
    kind as string,
    typeof serial === "string" && clean(serial) !== "" ? clean(serial) : null,
    now(),
  );
  return getItem(id);
}

export function archiveItem(id: string): void {
  getItem(id);
  const lent = db.prepare("SELECT 1 FROM loans WHERE item_id = ? AND status = 'active'").get(id);
  if (lent) throw conflict("This item is on loan.");
  db.prepare("UPDATE items SET archived_at = ? WHERE id = ?").run(now(), id);
}

export function deleteItem(id: string): void {
  getItem(id);
  db.prepare("DELETE FROM items WHERE id = ?").run(id);
}
