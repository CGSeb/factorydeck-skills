import { flush } from "../lib/mail.ts";
import { cleanUp } from "./clean-up.ts";
import { remindLate } from "./remind-late.ts";

cleanUp();
remindLate();
await flush();
