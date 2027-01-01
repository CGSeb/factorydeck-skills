import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export const db = new DatabaseSync(process.env.LENDERY_DB ?? "lendery.db");
db.exec("PRAGMA foreign_keys = ON");

export function newId(): string {
  return randomUUID();
}

export function transaction<T>(run: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = run();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
