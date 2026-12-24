import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aQuery, aRecord, barWith } from "~/testing/bar.tsx";
import { QueriesTab } from "~/tabs/queries/queries.tsx";
import type { DebugRecord } from "~/types/record.ts";

const queries = [
  aQuery({ sql: "select a", duration_ms: 1, connection: "main", bindings: [] }),
  aQuery({ sql: "select b", duration_ms: 5, connection: "replica", duplicate: true, bindings: [] }),
  aQuery({ sql: "select c", duration_ms: 3, connection: "main", duplicate: true, bindings: [] }),
];

async function show(extra: Partial<DebugRecord> = {}) {
  const record = aRecord([], { queries, ...extra });
  const { wrapper, store } = barWith({ record, boot: { editor: "vscode", root: "/app" } });
  const screen = await render(<QueriesTab record={record} />, { wrapper });
  return { screen, store };
}

const order = (screen: Awaited<ReturnType<typeof show>>["screen"]) =>
  screen
    .getByRole("row")
    .elements()
    .map((row) => row.querySelector("code")?.textContent);

describe("the Queries tab", () => {
  test("summarises the queries", async () => {
    const { screen } = await show();

    await expect.element(screen.getByText("3 queries in 9.00ms · 2 duplicates")).toBeVisible();
  });

  test("lists the queries in the order of the record", async () => {
    const { screen } = await show();

    expect(order(screen)).toEqual(["select a", "select b", "select c"]);
  });

  test("Slowest puts the longest query first", async () => {
    const { screen, store } = await show();

    store.setSort("duration");

    await expect.poll(() => order(screen)).toEqual(["select b", "select c", "select a"]);
  });

  test("Duplicates only keeps the duplicates", async () => {
    const { screen } = await show();

    await screen.getByRole("button", { name: "Duplicates only" }).click();

    await expect.poll(() => order(screen)).toEqual(["select b", "select c"]);
  });

  test("a connection keeps its own queries", async () => {
    const { screen } = await show();

    await screen.getByLabelText("Connection").selectOptions("main");

    await expect.poll(() => order(screen)).toEqual(["select a", "select c"]);
  });

  test("says no queries match when the filters leave nothing", async () => {
    const { screen, store } = await show({
      queries: [aQuery({ connection: "main", duplicate: true }), aQuery({ connection: "replica" })],
    });

    store.setConnection("replica");
    store.setOnlyDuplicates(true);

    await expect.element(screen.getByText("No queries match.")).toBeVisible();
  });

  test("says there are no queries for a record without queries", async () => {
    const { screen } = await show({ queries: [] });

    await expect.element(screen.getByText("No queries.")).toBeVisible();
  });

  test("says how many queries were excluded", async () => {
    const { screen } = await show({ queries: [], queries_excluded: 3 });

    await expect.element(screen.getByText("No queries. 3 excluded.")).toBeVisible();
  });
});

const shape = 'select * from "lines" where "order_id" = $1';

const loop = [
  aQuery({ sql: "select first", duration_ms: 2, bindings: [] }),
  aQuery({ sql: shape, bindings: ["1"], duration_ms: 1 }),
  aQuery({ sql: "select last", duration_ms: 4, bindings: [], duplicate: true }),
  aQuery({ sql: shape, bindings: ["2"], duration_ms: 2, duplicate: true }),
  aQuery({ sql: shape, bindings: ["3"], duration_ms: 3, duplicate: true }),
];

describe("repeated queries in the Queries tab", () => {
  test("become one row at the place of the first one", async () => {
    const { screen } = await show({ queries: loop });

    expect(order(screen)).toEqual(["select first", shape, "select last"]);
  });

  test("the summary still counts every query", async () => {
    const { screen } = await show({ queries: loop });

    await expect.element(screen.getByText(/^5 queries in 12ms/)).toBeVisible();
  });

  test("the group shows its count", async () => {
    const { screen } = await show({ queries: loop });

    await expect.element(screen.getByRole("button", { name: "×3" })).toBeVisible();
  });

  test("a click on the group lists its queries below it", async () => {
    const { screen } = await show({ queries: loop });

    await screen.getByRole("button", { name: "×3" }).click();

    await expect.element(screen.getByText("bindings: 3")).toBeVisible();
    expect(screen.getByRole("row").elements()).toHaveLength(6);
  });

  test("Slowest sorts the group by its total time", async () => {
    const { screen, store } = await show({ queries: loop });

    store.setSort("duration");

    await expect.poll(() => order(screen)).toEqual([shape, "select last", "select first"]);
  });

  test("Duplicates only filters first, so the group counts only the duplicates", async () => {
    const { screen } = await show({ queries: loop });

    await screen.getByRole("button", { name: "Duplicates only" }).click();

    await expect.element(screen.getByRole("button", { name: "×2" })).toBeVisible();
    expect(order(screen)).toEqual(["select last", shape]);
  });

  test("a group stays open when a filter changes", async () => {
    const { screen } = await show({ queries: loop });
    await screen.getByRole("button", { name: "×3" }).click();

    await screen.getByRole("button", { name: "Format SQL" }).click();

    await expect
      .element(screen.getByRole("button", { name: "×3" }))
      .toHaveAttribute("aria-expanded", "true");
  });
});
