// @vitest-environment node
import { beforeEach, expect, test } from "vitest";
import { addItem, addMember, call, reset } from "./api.ts";

beforeEach(() => {
  reset();
  addMember("ana");
  addMember("kim", "keeper");
  addItem("drill", "Drill");
});

test("an item has one active loan at most", async () => {
  expect((await call("ana", "POST", "/api/loans", { itemId: "drill" })).status).toBe(200);
  expect((await call("ana", "POST", "/api/loans", { itemId: "drill" })).status).toBe(409);
});

test("a keeper marks a loan returned", async () => {
  const { body } = await call("ana", "POST", "/api/loans", { itemId: "drill" });
  expect((await call("kim", "POST", `/api/loans/${body.id}/return`)).status).toBe(204);
  expect((await call("ana", "GET", "/api/loans")).body.data).toEqual([]);
});
