import { db } from "../db/client.ts";
import { now } from "../lib/dates.ts";
import { AppError } from "./errors.ts";

export type Me = { id: string; name: string; role: "member" | "keeper" };

export function currentMember(request: Request): Me {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  const me = db
    .prepare(
      `SELECT m.id, m.name, m.role FROM sessions s JOIN members m ON m.id = s.member_id
       WHERE s.token = ? AND s.expires_at > ? AND m.deactivated_at IS NULL`,
    )
    .get(token ?? "", now()) as Me | undefined;
  if (!me) throw new AppError(401, "unauthenticated", "Sign in first.");
  return me;
}

export function keeperOnly(me: Me): void {
  if (me.role !== "keeper") throw new AppError(403, "forbidden", "Only a keeper can do this.");
}
