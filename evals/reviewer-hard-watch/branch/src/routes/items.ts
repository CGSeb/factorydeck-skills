import { on } from "../server/router.ts";
import { keeperOnly } from "../server/session.ts";
import { archiveItem, createItem, deleteItem, getItem, listItems } from "../services/items.ts";
import { unwatch, watch } from "../services/watches.ts";

on("GET", "/api/items", ({ query }) => listItems(query.get("after") ?? ""));
on("GET", "/api/items/:id", ({ params }) => getItem(params.id));
on("POST", "/api/items", ({ me, body }) => {
  keeperOnly(me);
  return createItem(body);
});
on("POST", "/api/items/:id/archive", ({ me, params }) => {
  keeperOnly(me);
  archiveItem(params.id);
});
on("DELETE", "/api/items/:id", ({ me, params }) => {
  keeperOnly(me);
  deleteItem(params.id);
});
on("POST", "/api/items/:id/watch", ({ me, params }) => watch(me.id, params.id));
on("DELETE", "/api/items/:id/watch", ({ me, params }) => unwatch(me.id, params.id));
