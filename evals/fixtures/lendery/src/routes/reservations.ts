import { on } from "../server/router.ts";
import { cancel, listReservations, reserve } from "../services/reservations.ts";

on("GET", "/api/items/:id/reservations", ({ params }) => listReservations(params.id));
on("POST", "/api/items/:id/reservations", ({ me, params, body }) => reserve(me.id, params.id, body));
on("DELETE", "/api/reservations/:id", ({ me, params }) => cancel(me, params.id));
