import { describe, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-preact";

import { SearchInput } from "~/ui/search-input.tsx";

describe("search input", () => {
  test("is found by its accessible name as a search box", async () => {
    const screen = await render(<SearchInput aria-label="Search messages" />);

    await expect.element(screen.getByRole("searchbox", { name: "Search messages" })).toBeVisible();
  });

  test("reports what was typed", async () => {
    const typed: string[] = [];
    const screen = await render(
      <SearchInput
        aria-label="Search"
        onInput={(event) => typed.push(event.currentTarget.value)}
      />,
    );

    await userEvent.type(screen.getByRole("searchbox"), "ab");

    expect(typed).toEqual(["a", "ab"]);
  });

  test("shows the value it is given", async () => {
    const screen = await render(<SearchInput aria-label="Search" value="orders" />);

    await expect.element(screen.getByRole("searchbox")).toHaveValue("orders");
  });

  test("shows the placeholder", async () => {
    const screen = await render(<SearchInput aria-label="Search" placeholder="Search things" />);

    await expect.element(screen.getByPlaceholder("Search things")).toBeVisible();
  });
});
