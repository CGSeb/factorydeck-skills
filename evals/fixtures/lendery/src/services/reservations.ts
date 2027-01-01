import { db, newId } from "../db/client.ts";
import { isDay, today } from "../lib/dates.ts";
import { AppError, conflict, invalid, notFound } from "../server/errors.ts";
import type { Me } from "../server/session.ts";
import { getItem } from "./items.ts";

type Reservation = {
  id: string;
  item_id: string;
  member_id: string;
  starts_on: string;
  ends_on: string;
};

export function listReservations(itemId: string) {
  getItem(itemId);
  const data = db
    .prepare("SELECT * FROM reservations WHERE item_id = ? AND ends_on >= ? ORDER BY starts_on LIMIT 100")
    .all(itemId, today()) as Reservation[];
  return { data, next: null };
}

export function reserve(memberId: string, itemId: string, body: unknown): Reservation {
  const item = getItem(itemId);
  if (item.archived_at) throw conflict("This item is archived.");
  if (item.kind === "supply") throw conflict("Supplies cannot be reserved.");
  const { startsOn, endsOn } = (body ?? {}) as { startsOn?: string; endsOn?: string };
  if (!startsOn || !endsOn || !isDay(startsOn) || !isDay(endsOn) || endsOn < startsOn) {
    throw invalid("Choose a first and a last day.");
  }
  const taken = db
    .prepare("SELECT 1 FROM reservations WHERE item_id = ? AND starts_on <= ? AND ends_on >= ?")
    .get(itemId, endsOn, startsOn);
  if (taken) throw conflict("These days are reserved.");
  const id = newId();
  db.prepare("INSERT INTO reservations VALUES (?, ?, ?, ?, ?)").run(id, itemId, memberId, startsOn, endsOn);
  return db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as Reservation;
}

export function cancel(me: Me, id: string): void {
  const reservation = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as
    | Reservation
    | undefined;
  if (!reservation) throw notFound("Reservation");
  if (reservation.member_id !== me.id && me.role !== "keeper") {
    throw new AppError(403, "forbidden", "This reservation is not yours.");
  }
  db.prepare("DELETE FROM reservations WHERE id = ?").run(id);
}
