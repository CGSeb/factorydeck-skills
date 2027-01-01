// @vitest-environment node
import { beforeEach, expect, test } from "vitest";
import { addItem, addMember, call, reset } from "./api.ts";

beforeEach(() => {
  reset();
  addMember("ana");
  addItem("1", "Cordless Drill");
  addItem("2", "Écran 24");
  addItem("3", "Cable 100% cotton");
  addItem("4", "usb_hub");
});

const search = async (text: string) => {
  const { body } = await call("ana", "GET", `/api/items?q=${encodeURIComponent(text)}`);
  return body.data.map((item: { name: string }) => item.name);
};

test("finds a part of the name, whatever the case", async () => {
  expect(await search("drill")).toEqual(["Cordless Drill"]);
  expect(await search("DRILL")).toEqual(["Cordless Drill"]);
  expect(await search("Écran")).toEqual(["Écran 24"]);
});

test("special characters are ordinary characters", async () => {
  expect(await search("%")).toEqual(["Cable 100% cotton"]);
  expect(await search("_")).toEqual(["usb_hub"]);
  expect(await search("\\")).toEqual([]);
});

test("ignores the spaces around the text", async () => {
  expect(await search("  cordless   drill ")).toEqual(["Cordless Drill"]);
  expect(await search("   ")).toHaveLength(4);
});

test("a search has pages too", async () => {
  for (let n = 100; n < 205; n++) addItem(`p${n}`, `Lamp ${n}`);
  const first = await call("ana", "GET", "/api/items?q=lamp");
  expect(first.body.data).toHaveLength(100);
  expect(first.body.next).toBe("p199");
  const second = await call("ana", "GET", "/api/items?q=lamp&after=p199");
  expect(second.body.data).toHaveLength(5);
  expect(second.body.next).toBeNull();
});
