import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ItemsPage } from "../src/ui/ItemsPage.tsx";

test("says when there is no item", () => {
  render(<ItemsPage items={[]} />);
  expect(screen.getByText("No items yet.")).toBeTruthy();
});
