import { createServer } from "node:http";
import "../routes/items.ts";
import "../routes/loans.ts";
import "../routes/members.ts";
import "../routes/reservations.ts";
import { flush } from "../lib/mail.ts";
import { handle } from "./router.ts";
import { toWebRequest, writeWebResponse } from "./node.ts";

createServer(async (incoming, outgoing) => {
  await writeWebResponse(outgoing, await handle(toWebRequest(incoming)));
  await flush();
}).listen(Number(process.env.PORT ?? 8080));
