import { db, newId, transaction } from "../db/client.ts";
import { isDay, now, today } from "../lib/dates.ts";
import { conflict, invalid, notFound } from "../server/errors.ts";
import { getItem } from "./items.ts";
import { page, PAGE_SIZE } from "./pages.ts";
import { tellWatchers } from "./watches.ts";

export type Loan = {
  id: string;
  item_id: string;
  member_id: string;
  quantity: number;
  status: "active" | "returned" | "lost";
  borrowed_at: string;
  due_on: string | null;
  closed_at: string | null;
};

type NewLoan = { itemId: string; memberId: string; quantity: number; dueOn: string | null };

function getLoan(id: string): Loan {
  const loan = db.prepare("SELECT * FROM loans WHERE id = ?").get(id) as Loan | undefined;
  if (!loan) throw notFound("Loan");
  return loan;
}

function open({ itemId, memberId, quantity, dueOn }: NewLoan): Loan {
  const id = newId();
  db.prepare(
    `INSERT INTO loans (id, item_id, member_id, quantity, status, borrowed_at, due_on)
     VALUES (?, ?, ?, ?, 'active', ?, ?)`,
  ).run(id, itemId, memberId, quantity, now(), dueOn);
  return getLoan(id);
}

function dueDate(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || !isDay(value)) throw invalid("The due date is not a date.");
  if (value < today()) throw invalid("The due date is in the past.");
  return value;
}

export function listLoans(after: string) {
  const rows = db
    .prepare("SELECT * FROM loans WHERE status = 'active' AND id > ? ORDER BY id LIMIT ?")
    .all(after, PAGE_SIZE + 1) as Loan[];
  return page(rows, (loan) => loan.id);
}

export function borrow(memberId: string, body: unknown): Loan {
  const { itemId, quantity = 1, dueOn } = (body ?? {}) as Partial<NewLoan>;
  if (typeof itemId !== "string") throw invalid("Choose an item.");
  const item = getItem(itemId);
  if (item.archived_at) throw conflict("This item is archived.");
  if (item.kind === "supply") {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
      throw invalid("The quantity goes from 1 to 500.");
    }
    return transaction(() => {
      const loan = open({ itemId, memberId, quantity, dueOn: null });
      closeLoan(loan.id, "returned");
      return getLoan(loan.id);
    });
  }
  const lent = db.prepare("SELECT 1 FROM loans WHERE item_id = ? AND status = 'active'").get(itemId);
  if (lent) throw conflict("This item is on loan.");
  return open({ itemId, memberId, quantity: 1, dueOn: dueDate(dueOn) });
}

function close(id: string, status: "returned" | "lost"): void {
  if (getLoan(id).status !== "active") throw conflict("This loan is closed.");
  db.prepare("UPDATE loans SET status = ?, closed_at = ? WHERE id = ?").run(status, now(), id);
}

export function closeLoan(id: string, status: "returned" | "lost"): void {
  transaction(() => {
    close(id, status);
    if (status === "returned") tellWatchers(getLoan(id).item_id);
  });
}

export function extendLoan(id: string, body: unknown): Loan {
  const loan = getLoan(id);
  const dueOn = dueDate((body as { dueOn?: unknown } | null)?.dueOn);
  return transaction(() => {
    close(id, "returned");
    return open({
      itemId: loan.item_id,
      memberId: loan.member_id,
      quantity: loan.quantity,
      dueOn,
    });
  });
}
