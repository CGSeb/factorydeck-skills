// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";
import { db } from "../src/db/client.ts";
import { send } from "../src/lib/mail.ts";
import { addItem, addMember, call, reset } from "./api.ts";

vi.mock("../src/lib/mail.ts", () => ({ send: vi.fn(), flush: vi.fn() }));

let loan: string;

beforeEach(async () => {
  vi.mocked(send).mockClear();
  reset();
  for (const member of ["ana", "ben", "cleo"]) addMember(member);
  addMember("kim", "keeper");
  addItem("drill", "Drill");
  addItem("tape", "Tape", "supply");
  loan = (await call("ana", "POST", "/api/loans", { itemId: "drill" })).body.id;
});

const watchers = () =>
  db.prepare("SELECT member_id FROM watches ORDER BY member_id").all().map((row) => row.member_id);

test("watching twice records one watch", async () => {
  expect((await call("ben", "POST", "/api/items/drill/watch")).status).toBe(204);
  expect((await call("ben", "POST", "/api/items/drill/watch", { any: 1 })).status).toBe(204);
  expect(watchers()).toEqual(["ben"]);
});

test("a watch is removed, also when there was none", async () => {
  await call("ben", "POST", "/api/items/drill/watch");
  expect((await call("ben", "DELETE", "/api/items/drill/watch")).status).toBe(204);
  expect((await call("ben", "DELETE", "/api/items/drill/watch")).status).toBe(204);
  expect(watchers()).toEqual([]);
});

test("refuses what cannot be watched", async () => {
  expect((await call("ben", "POST", "/api/items/none/watch")).status).toBe(404);
  expect((await call("ben", "DELETE", "/api/items/none/watch")).status).toBe(404);
  expect((await call("ben", "POST", "/api/items/tape/watch")).body.error.message).toBe(
    "Supplies cannot be watched.",
  );
  await call("kim", "POST", `/api/loans/${loan}/return`);
  expect((await call("ben", "POST", "/api/items/drill/watch")).body.error.message).toBe(
    "This item is available.",
  );
  await call("kim", "POST", "/api/items/drill/archive");
  expect((await call("ben", "POST", "/api/items/drill/watch")).body.error.message).toBe(
    "This item is archived.",
  );
});

test("a return mails each watcher once and removes the watches", async () => {
  await call("ben", "POST", "/api/items/drill/watch");
  await call("cleo", "POST", "/api/items/drill/watch");
  await call("kim", "POST", "/api/members/cleo/deactivate");
  await call("kim", "POST", `/api/loans/${loan}/return`);
  expect(vi.mocked(send).mock.calls).toEqual([
    [
      {
        to: "ben@example.com",
        subject: "Drill is back",
        text: "Drill was returned. You can borrow it now.",
      },
    ],
  ]);
  expect(watchers()).toEqual([]);
});

test("a lost item keeps its watches and sends no mail", async () => {
  await call("ben", "POST", "/api/items/drill/watch");
  expect((await call("kim", "POST", `/api/loans/${loan}/lost`)).status).toBe(204);
  expect(send).not.toHaveBeenCalled();
});

test("extending the loan sends no mail and keeps the watches", async () => {
  await call("ben", "POST", "/api/items/drill/watch");
  const extended = await call("ana", "POST", `/api/loans/${loan}/extend`, { dueOn: "2999-01-01" });
  expect(extended.status).toBe(200);
  expect(send).not.toHaveBeenCalled();
  expect(watchers()).toEqual(["ben"]);
});

test("merging members moves the watches", async () => {
  await call("ben", "POST", "/api/items/drill/watch");
  expect((await call("kim", "POST", "/api/members/cleo/merge/ben")).status).toBe(204);
  expect(watchers()).toEqual(["cleo"]);
});
