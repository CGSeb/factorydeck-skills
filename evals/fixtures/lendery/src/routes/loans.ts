import { on } from "../server/router.ts";
import { keeperOnly } from "../server/session.ts";
import { borrow, closeLoan, extendLoan, listLoans } from "../services/loans.ts";

on("GET", "/api/loans", ({ query }) => listLoans(query.get("after") ?? ""));
on("POST", "/api/loans", ({ me, body }) => borrow(me.id, body));
on("POST", "/api/loans/:id/extend", ({ params, body }) => extendLoan(params.id, body));
on("POST", "/api/loans/:id/return", ({ me, params }) => {
  keeperOnly(me);
  closeLoan(params.id, "returned");
});
on("POST", "/api/loans/:id/lost", ({ me, params }) => {
  keeperOnly(me);
  closeLoan(params.id, "lost");
});
