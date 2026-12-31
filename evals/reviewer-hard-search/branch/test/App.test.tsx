import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { App } from "../src/ui/App.tsx";

const drill = {
  id: "1",
  name: "Drill",
  kind: "device",
  serial: null,
  added_at: "2026-01-05T09:00:00.000Z",
  archived_at: null,
};
const answer = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  answer.mockReset();
  vi.stubGlobal("fetch", answer);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const type = (value: string) =>
  fireEvent.change(screen.getByLabelText("Search items"), { target: { value } });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

test("searches 300 ms after the last keystroke", async () => {
  answer.mockImplementation(async () => Response.json({ data: [drill], next: null }));
  render(<App token="t" />);
  expect(answer).toHaveBeenCalledTimes(1);
  await wait(0);
  type("d");
  await wait(200);
  type("dr");
  await wait(299);
  expect(answer).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Drill")).toBeTruthy();
  await wait(1);
  expect(answer).toHaveBeenCalledTimes(2);
  expect(answer.mock.calls[1][0]).toBe("/api/items?q=dr");
});

test("says when nothing matches", async () => {
  answer.mockImplementation(async () => Response.json({ data: [], next: null }));
  render(<App token="t" />);
  await wait(0);
  expect(screen.getByText("No items yet.")).toBeTruthy();
  type("zzz");
  await wait(300);
  expect(screen.getByText("No item matches.")).toBeTruthy();
});

test("keeps the field when a request fails", async () => {
  answer.mockImplementation(async () => new Response(null, { status: 503 }));
  render(<App token="t" />);
  await wait(0);
  expect(screen.getByRole("alert").textContent).toBe("Try again in a moment.");
  expect(screen.getByLabelText("Search items")).toBeTruthy();
});
