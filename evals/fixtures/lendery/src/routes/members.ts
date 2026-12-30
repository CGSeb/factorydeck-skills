import { on } from "../server/router.ts";
import { keeperOnly } from "../server/session.ts";
import { deactivate, deleteMember, listMembers, merge, reactivate } from "../services/members.ts";

on("GET", "/api/members", ({ query }) => listMembers(query.get("after") ?? ""));
on("POST", "/api/members/:id/deactivate", ({ me, params }) => {
  keeperOnly(me);
  deactivate(params.id);
});
on("POST", "/api/members/:id/reactivate", ({ me, params }) => {
  keeperOnly(me);
  reactivate(params.id);
});
on("POST", "/api/members/:id/merge/:duplicate", ({ me, params }) => {
  keeperOnly(me);
  merge(params.id, params.duplicate);
});
on("DELETE", "/api/members/:id", ({ me, params }) => {
  keeperOnly(me);
  deleteMember(params.id);
});
