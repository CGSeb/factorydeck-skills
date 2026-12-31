import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import type { Item } from "../src/services/items.ts";
import { ItemsPage } from "../src/ui/ItemsPage.tsx";

afterEach(cleanup);

const item = (kind: Item["kind"]): Item => ({
  id: kind,
  name: `A ${kind}`,
  kind,
  serial: null,
  added_at: "2026-01-05T09:00:00.000Z",
  archived_at: null,
});

test("says when there is no item", () => {
  render(<ItemsPage items={[]} />);
  expect(screen.getByText("No items yet.")).toBeTruthy();
  expect(screen.queryByRole("table")).toBeNull();
});

test("shows the kind of each item between its name and its serial", () => {
  render(<ItemsPage items={[item("device"), item("book"), item("key"), item("supply")]} />);
  const headers = screen.getAllByRole("columnheader").map((cell) => cell.textContent);
  expect(headers).toEqual(["Name", "Kind", "Serial", "Added"]);
  const rows = screen.getAllByRole("row").slice(1);
  const cells = rows.map((row) =>
    Array.from(row.querySelectorAll("td"), (cell) => cell.textContent).slice(0, 3),
  );
  expect(cells).toEqual([
    ["A device", "Device", "–"],
    ["A book", "Book", "–"],
    ["A key", "Key", "–"],
    ["A supply", "Supply", "–"],
  ]);
});
