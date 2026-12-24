import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { PairsTable } from "~/tabs/request/pairs-table.tsx";

describe("a table of pairs", () => {
  test("shows the heading and each name with its value", async () => {
    const screen = await render(
      <PairsTable heading="Request headers" pairs={[["accept", "text/html"]]} />,
    );

    await expect.element(screen.getByRole("heading", { name: "Request headers" })).toBeVisible();
    await expect.element(screen.getByRole("rowheader", { name: "accept" })).toBeVisible();
    await expect.element(screen.getByText("text/html")).toBeVisible();
  });

  test("shows nothing when there are no pairs", async () => {
    const screen = await render(<PairsTable heading="Cookies" pairs={[]} />);

    await expect.element(screen.getByRole("heading")).not.toBeInTheDocument();
  });

  test("shows nothing when the pairs are missing", async () => {
    const screen = await render(<PairsTable heading="Cookies" pairs={undefined} />);

    await expect.element(screen.getByRole("table")).not.toBeInTheDocument();
  });

  test("a value with markup is shown as text", async () => {
    const screen = await render(<PairsTable heading="Details" pairs={[["x", "<b>y</b>"]]} />);

    expect(screen.container.querySelector("b")).toBeNull();
    await expect.element(screen.getByText("<b>y</b>")).toBeVisible();
  });
});
