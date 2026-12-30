import { db } from "../db/client.ts";
import { daysBefore, now, today } from "../lib/dates.ts";

const KEEP_CLOSED_LOANS_DAYS = 180;

export function cleanUp(): void {
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now());
  db.prepare("DELETE FROM reservations WHERE ends_on < ?").run(today());
  db.prepare("DELETE FROM loans WHERE status <> 'active' AND closed_at < ?").run(
    daysBefore(KEEP_CLOSED_LOANS_DAYS),
  );
}
