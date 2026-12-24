import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { barWith } from "~/testing/bar.tsx";
import { QueriesToolbar } from "~/tabs/queries/queries-toolbar.tsx";

type Options = { connections?: string[]; hasDuplicates?: boolean };

async function show({ connections = ["main"], hasDuplicates = false }: Options = {}) {
  const { wrapper, store } = barWith();
  const screen = await render(
    <QueriesToolbar
      summary="3 queries in 4.00ms"
      connections={connections}
      hasDuplicates={hasDuplicates}
    />,
    { wrapper },
  );
  return { screen, store };
}

describe("the Queries toolbar", () => {
  test("shows the summary", async () => {
    const { screen } = await show();

    await expect.element(screen.getByText("3 queries in 4.00ms")).toBeVisible();
  });

  test("has no connection filter for one connection", async () => {
    const { screen } = await show({ connections: ["main"] });

    await expect.element(screen.getByLabelText("Connection")).not.toBeInTheDocument();
  });

  test("lists all connections and each name for several connections", async () => {
    const { screen } = await show({ connections: ["main", "replica"] });

    const names = screen
      .getByRole("option")
      .elements()
      .map((option) => option.textContent);

    expect(names).toEqual(["All connections", "main", "replica"]);
  });

  test("choosing a connection filters by it", async () => {
    const { screen, store } = await show({ connections: ["main", "replica"] });

    await screen.getByLabelText("Connection").selectOptions("replica");

    expect(store.state.connection).toBe("replica");
  });

  test("shows All connections when the saved connection is not in the record", async () => {
    const { screen, store } = await show({ connections: ["main", "replica"] });
    store.setConnection("gone");

    await expect.element(screen.getByLabelText("Connection")).toHaveValue("");
  });

  test("has no Duplicates only button when there are no duplicates", async () => {
    const { screen } = await show({ hasDuplicates: false });

    await expect
      .element(screen.getByRole("button", { name: "Duplicates only" }))
      .not.toBeInTheDocument();
  });

  test("Duplicates only is pressed after a click and released after a second one", async () => {
    const { screen } = await show({ hasDuplicates: true });
    const button = screen.getByRole("button", { name: "Duplicates only" });

    await button.click();
    await expect.element(button).toHaveAttribute("aria-pressed", "true");
    await button.click();

    await expect.element(button).toHaveAttribute("aria-pressed", "false");
  });

  test("Format SQL is pressed after a click", async () => {
    const { screen, store } = await show();

    await screen.getByRole("button", { name: "Format SQL" }).click();

    await expect
      .element(screen.getByRole("button", { name: "Format SQL" }))
      .toHaveAttribute("aria-pressed", "true");
    expect(store.state.formatSql).toBe(true);
  });

  test("In order is the order at first, and Slowest takes over after a click", async () => {
    const { screen, store } = await show();

    await expect
      .element(screen.getByRole("button", { name: "time sort" }))
      .toHaveAttribute("aria-pressed", "true");
    await screen.getByRole("button", { name: "duration sort" }).click();

    await expect
      .element(screen.getByRole("button", { name: "duration sort" }))
      .toHaveAttribute("aria-pressed", "true");
    expect(store.state.sortQueries).toBe("duration");
  });
});
