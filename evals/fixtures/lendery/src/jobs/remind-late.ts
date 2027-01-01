import { db } from "../db/client.ts";
import { today } from "../lib/dates.ts";
import { send } from "../lib/mail.ts";

type Late = { email: string; item: string; due_on: string };

export function remindLate(): void {
  const late = db
    .prepare(
      `SELECT m.email, i.name AS item, l.due_on FROM loans l
       JOIN members m ON m.id = l.member_id JOIN items i ON i.id = l.item_id
       WHERE l.status = 'active' AND l.due_on < ?`,
    )
    .all(today()) as Late[];
  for (const { email, item, due_on } of late) {
    send({ to: email, subject: `${item} is late`, text: `${item} was due on ${due_on}.` });
  }
}
