import { describe, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-preact";

import { groupRows, type Group } from "~/tabs/queries/group-queries.ts";
import { QueryGroup } from "~/tabs/queries/query-group.tsx";
import { answering, aQuery, aRecord, barWith } from "~/testing/bar.tsx";
import type { Query } from "~/types/record.ts";
import { Table } from "~/ui/table.tsx";

const shape = 'select * from "lines" where "order_id" = $1';

const loop = [
  aQuery({ sql: shape, bindings: ["1"], duration_ms: 1, origin: "src/a.rs:5" }),
  aQuery({ sql: shape, bindings: ["2"], duration_ms: 3, origin: "src/a.rs:5" }),
  aQuery({ sql: shape, bindings: ["3"], duration_ms: 2, origin: "src/a.rs:5" }),
];

async function show(queries: Query[] = loop, order: "time" | "duration" = "time") {
  const rows = queries.map((query, index) => ({ query, index }));
  const group = groupRows(rows, queries)[0] as Group;
  const { api, calls } = answering(() => Response.json({ plan: ["Seq Scan"] }));
  const { wrapper, store } = barWith({
    api,
    record: aRecord([], { queries }),
    boot: { editor: "vscode", root: "/app" },
    sent: { explain: true, query_result: true },
  });
  const screen = await render(
    <Table>
      <QueryGroup group={group} order={order} longest={10} />
    </Table>,
    { wrapper },
  );
  return { screen, store, calls };
}

const toggle = (screen: Awaited<ReturnType<typeof show>>["screen"]) =>
  screen.getByRole("button", { name: "×3" });

describe("a group of repeated queries", () => {
  test("shows the count, the total time and the SQL once", async () => {
    const { screen } = await show();

    await expect.element(toggle(screen)).toBeVisible();
    await expect.element(screen.getByText("6.00ms")).toBeVisible();
    await expect.element(screen.getByText(shape)).toBeVisible();
  });

  test("says other values when the values differ", async () => {
    const { screen } = await show();

    await expect.element(screen.getByText(/same query, other values/)).toBeVisible();
  });

  test("says same values when every query has the same values", async () => {
    const { screen } = await show([
      aQuery({ sql: shape, bindings: ["7"] }),
      aQuery({ sql: shape, bindings: ["7"] }),
      aQuery({ sql: shape, bindings: ["7"] }),
    ]);

    await expect.element(screen.getByText(/same query, same values/)).toBeVisible();
  });

  test("links the source when all queries share it", async () => {
    const { screen } = await show();

    await expect.element(screen.getByRole("link", { name: /a\.rs:5/ })).toBeVisible();
  });

  test("shows no source when the queries come from several places", async () => {
    const { screen } = await show([
      aQuery({ sql: shape, origin: "src/a.rs:5" }),
      aQuery({ sql: shape, origin: "src/b.rs:9" }),
      aQuery({ sql: shape, origin: "src/a.rs:5" }),
    ]);

    await expect.element(screen.getByRole("link")).not.toBeInTheDocument();
  });

  test("says how many queries are flagged duplicate", async () => {
    const { screen } = await show([
      aQuery({ sql: shape, duplicate: true }),
      aQuery({ sql: shape, duplicate: true }),
      aQuery({ sql: shape }),
    ]);

    await expect.element(screen.getByText("2 duplicates")).toBeVisible();
  });

  test("says slow when one of the queries is slow", async () => {
    const { screen } = await show([
      aQuery({ sql: shape }),
      aQuery({ sql: shape, slow: true }),
      aQuery({ sql: shape }),
    ]);

    await expect.element(screen.getByText("slow", { exact: true })).toBeVisible();
  });

  test("shows neither flag when no query is slow or duplicate", async () => {
    const { screen } = await show();

    await expect.element(screen.getByText("slow", { exact: true })).not.toBeInTheDocument();
    await expect.element(screen.getByText(/duplicate/)).not.toBeInTheDocument();
  });
});

describe("opening a group", () => {
  test("is closed at first", async () => {
    const { screen } = await show();

    await expect.element(toggle(screen)).toHaveAttribute("aria-expanded", "false");
    await expect.element(screen.getByText("bindings: 1")).not.toBeInTheDocument();
  });

  test("a click opens it and lists every query with its own values and buttons", async () => {
    const { screen } = await show();

    await toggle(screen).click();

    await expect.element(toggle(screen)).toHaveAttribute("aria-expanded", "true");
    await expect.element(screen.getByText("bindings: 1")).toBeVisible();
    await expect.element(screen.getByText("bindings: 2")).toBeVisible();
    await expect.element(screen.getByText("bindings: 3")).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy" }).elements()).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Explain" }).elements()).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Run" }).elements()).toHaveLength(3);
  });

  test("opens by keyboard with Enter", async () => {
    const { screen } = await show();
    toggle(screen).element().focus();

    await userEvent.keyboard("{Enter}");

    await expect.element(toggle(screen)).toHaveAttribute("aria-expanded", "true");
  });

  test("a second click closes it", async () => {
    const { screen } = await show();
    await toggle(screen).click();

    await toggle(screen).click();

    await expect.element(toggle(screen)).toHaveAttribute("aria-expanded", "false");
    await expect.element(screen.getByText("bindings: 1")).not.toBeInTheDocument();
  });

  test("keeps the open state in the store, per request", async () => {
    const { screen, store } = await show();

    await toggle(screen).click();

    expect([...store.state.openGroups]).toEqual(["1:0"]);
  });

  test("does not repeat the SQL text in the rows of an open group", async () => {
    const { screen } = await show();

    await toggle(screen).click();

    expect(screen.container.querySelectorAll("code")).toHaveLength(1);
  });

  test("lists the queries in the order of the record", async () => {
    const { screen } = await show();

    await toggle(screen).click();

    expect(timesOf(screen)).toEqual(["1.00ms", "3.00ms", "2.00ms"]);
  });

  test("lists the slowest first when the order is Slowest", async () => {
    const { screen } = await show(loop, "duration");

    await toggle(screen).click();

    expect(timesOf(screen)).toEqual(["3.00ms", "2.00ms", "1.00ms"]);
  });

  test("the Explain button of the second query asks about the second query", async () => {
    const { screen, calls } = await show();
    await toggle(screen).click();

    await screen.getByRole("button", { name: "Explain" }).nth(1).click();

    await expect
      .poll(() => calls.map((call) => call.url))
      .toEqual(["/_debugbar/requests/1/queries/1/explain"]);
  });
});

const timesOf = (screen: Awaited<ReturnType<typeof show>>["screen"]) =>
  screen
    .getByRole("row")
    .elements()
    .slice(1)
    .map((row) => row.querySelector("td")?.textContent);
