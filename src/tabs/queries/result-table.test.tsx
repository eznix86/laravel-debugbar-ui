import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { ResultTable } from "~/tabs/queries/result-table.tsx";
import type { RowsState } from "~/store/state.ts";

const show = (result: RowsState) => render(<ResultTable result={result} />);

describe("the result table", () => {
  test("says it is running while it loads", async () => {
    const screen = await show({ loading: true });

    await expect.element(screen.getByText("Running…")).toBeVisible();
  });

  test("shows the error text of a failure", async () => {
    const screen = await show({ error: "The query could not run (500)." });

    await expect.element(screen.getByText("The query could not run (500).")).toBeVisible();
  });

  test("says there are no rows", async () => {
    const screen = await show({ columns: ["id"], rows: [] });

    await expect.element(screen.getByText("No rows.")).toBeVisible();
  });

  test("shows a column header for each column and a cell for each value", async () => {
    const screen = await show({ columns: ["id", "name"], rows: [[1, "Ann"]] });

    await expect.element(screen.getByRole("columnheader", { name: "id" })).toBeVisible();
    await expect.element(screen.getByRole("columnheader", { name: "name" })).toBeVisible();
    await expect.element(screen.getByRole("cell", { name: "1" })).toBeVisible();
    await expect.element(screen.getByRole("cell", { name: "Ann" })).toBeVisible();
  });

  test("writes a null value as null and an object as JSON", async () => {
    const screen = await show({ columns: ["a", "b"], rows: [[null, { x: 1 }]] });

    await expect.element(screen.getByRole("cell", { name: "null" })).toBeVisible();
    await expect.element(screen.getByRole("cell", { name: '{"x":1}' })).toBeVisible();
  });

  test.each([
    [1, "1 row"],
    [2, "2 rows"],
  ])("counts %i rows as %s", async (count, text) => {
    const screen = await show({
      columns: ["id"],
      rows: Array.from({ length: count }, (_, index) => [index]),
    });

    await expect.element(screen.getByText(text)).toBeVisible();
  });

  test("says when only the first 100 rows are shown", async () => {
    const screen = await show({
      columns: ["id"],
      rows: Array.from({ length: 100 }, (_, index) => [index]),
    });

    await expect.element(screen.getByText("100 rows, first 100 only")).toBeVisible();
  });
});
