import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { answering, aQuery, aRecord, barWith } from "~/testing/bar.tsx";
import { QueryRow } from "~/tabs/queries/query-row.tsx";
import type { Query } from "~/types/record.ts";
import { Table } from "~/ui/table.tsx";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

type Options = {
  routes?: Parameters<typeof answering>[0];
  features?: Record<string, boolean>;
  format?: boolean;
};

async function show(query: Partial<Query> = {}, options: Options = {}) {
  const { api, calls } = answering(options.routes ?? (() => json({})));
  const { wrapper, store } = barWith({
    record: aRecord(),
    api,
    boot: { editor: "vscode", root: "/app" },
    sent: { explain: true, query_result: true, ...options.features },
  });
  store.state.formatSql = options.format ?? false;
  const screen = await render(
    <Table>
      <QueryRow query={aQuery(query)} index={0} longest={4} />
    </Table>,
    { wrapper },
  );
  return { screen, calls, store };
}

describe("a query row", () => {
  test("shows the time, the SQL and the connection", async () => {
    const { screen } = await show({ duration_ms: 3.256, connection: "replica", sql: "select 1" });

    await expect.element(screen.getByText("3.26ms")).toBeVisible();
    await expect.element(screen.getByText("select 1")).toBeVisible();
    await expect.element(screen.getByText(/replica/)).toBeVisible();
  });

  test("links the place that ran the query to the editor", async () => {
    const { screen } = await show({ origin: "src/orders.rs:57", location: "src/orders.rs:57" });

    await expect.element(screen.getByRole("link", { name: /orders\.rs:57/ })).toBeVisible();
  });

  test("says where the query was built when that is another place", async () => {
    const { screen } = await show({ origin: "src/orders.rs:57", location: "src/model.rs:197" });

    await expect.element(screen.getByText(/built at/)).toBeVisible();
    await expect.element(screen.getByRole("link", { name: /model\.rs:197/ })).toBeVisible();
  });

  test("says nothing about a build place when it is the same", async () => {
    const { screen } = await show({ origin: "src/a.rs:1", location: "src/a.rs:1" });

    await expect.element(screen.getByText(/built at/)).not.toBeInTheDocument();
  });

  test("lists the bindings", async () => {
    const { screen } = await show({ bindings: ["7", "paid"] });

    await expect.element(screen.getByText("bindings: 7, paid")).toBeVisible();
  });

  test("shows no bindings line for a query without values", async () => {
    const { screen } = await show({ bindings: [] });

    await expect.element(screen.getByText(/bindings:/)).not.toBeInTheDocument();
  });

  test.each([
    [{ duplicate: true }, "duplicate"],
    [{ bindings_hidden: true }, "values hidden"],
    [{ slow: true }, "slow"],
  ])("flags %j as %s", async (extra, flag) => {
    const { screen } = await show(extra);

    await expect.element(screen.getByText(flag, { exact: true })).toBeVisible();
  });

  test("shows no flag for an ordinary query", async () => {
    const { screen } = await show();

    await expect.element(screen.getByText("duplicate", { exact: true })).not.toBeInTheDocument();
    await expect.element(screen.getByText("slow", { exact: true })).not.toBeInTheDocument();
  });

  test("offers a call stack only when there is more than one frame", async () => {
    const { screen } = await show({ backtrace: ["src/a.rs:1"] });

    await expect.element(screen.getByText(/Call stack/)).not.toBeInTheDocument();
  });

  test("names the number of frames of the call stack", async () => {
    const { screen } = await show({ backtrace: ["src/a.rs:1", "src/b.rs:2"] });

    await expect.element(screen.getByText("Call stack (2)")).toBeVisible();
  });

  test("puts each clause on its own line when Format SQL is on", async () => {
    const { screen } = await show({ sql: "select 1 from t" }, { format: true });

    expect(screen.container.querySelector("code")?.textContent).toBe("select 1\nfrom t");
  });
});

describe("the buttons of a query row", () => {
  test("a query that cannot be explained has no Explain button", async () => {
    const { screen } = await show({ explainable: false });

    await expect.element(screen.getByRole("button", { name: "Explain" })).not.toBeInTheDocument();
  });

  test("a package without the explain feature has no Explain button", async () => {
    const { screen } = await show({ explainable: true }, { features: { explain: false } });

    await expect.element(screen.getByRole("button", { name: "Explain" })).not.toBeInTheDocument();
  });

  test("a query that cannot run has no Run button", async () => {
    const { screen } = await show({ runnable: false });

    await expect.element(screen.getByRole("button", { name: "Run" })).not.toBeInTheDocument();
  });

  test("a package without the query result feature has no Run button", async () => {
    const { screen } = await show({ runnable: true }, { features: { query_result: false } });

    await expect.element(screen.getByRole("button", { name: "Run" })).not.toBeInTheDocument();
  });

  test("Explain shows the plan the server sends", async () => {
    const { screen, calls } = await show(
      { explainable: true },
      { routes: () => json({ plan: ["Seq Scan on orders"] }) },
    );

    await screen.getByRole("button", { name: "Explain" }).click();

    await expect.element(screen.getByText("Seq Scan on orders")).toBeVisible();
    expect(calls.map((call) => call.url)).toEqual(["/_debugbar/requests/1/queries/0/explain"]);
  });

  test("Explain is pressed while its plan is shown, and a second click hides the plan", async () => {
    const { screen } = await show(
      { explainable: true },
      { routes: () => json({ plan: ["Seq Scan on orders"] }) },
    );
    const button = screen.getByRole("button", { name: "Explain" });
    await button.click();
    await expect.element(button).toHaveAttribute("aria-pressed", "true");

    await button.click();

    await expect.element(screen.getByText("Seq Scan on orders")).not.toBeInTheDocument();
    await expect.element(button).toHaveAttribute("aria-pressed", "false");
  });

  test("Explain says it is explaining until the server answers", async () => {
    const { screen } = await show(
      { explainable: true },
      { routes: () => new Promise<Response>(() => {}) },
    );

    await screen.getByRole("button", { name: "Explain" }).click();

    await expect.element(screen.getByText("Explaining…")).toBeVisible();
  });

  test("Explain shows an error text when the server answers with something that is not JSON", async () => {
    const { screen } = await show(
      { explainable: true },
      { routes: () => new Response("<html>oops</html>", { status: 502 }) },
    );

    await screen.getByRole("button", { name: "Explain" }).click();

    await expect.element(screen.getByText("Explain failed (502).")).toBeVisible();
  });

  test("Explain shows an error text when the network fails", async () => {
    const { screen } = await show(
      { explainable: true },
      { routes: () => Promise.reject(new Error("offline")) },
    );

    await screen.getByRole("button", { name: "Explain" }).click();

    await expect.element(screen.getByText("Explain failed (network error).")).toBeVisible();
  });

  test("Run shows the rows the server sends", async () => {
    const { screen, calls } = await show(
      { runnable: true },
      { routes: () => json({ columns: ["id"], rows: [[41]] }) },
    );

    await screen.getByRole("button", { name: "Run" }).click();

    await expect.element(screen.getByRole("cell", { name: "41" })).toBeVisible();
    expect(calls.map((call) => call.url)).toEqual(["/_debugbar/requests/1/queries/0/result"]);
  });

  test("Run shows the message of a refused query", async () => {
    const { screen } = await show(
      { runnable: true },
      { routes: () => json({ message: "Only select is allowed." }, 403) },
    );

    await screen.getByRole("button", { name: "Run" }).click();

    await expect.element(screen.getByText("Only select is allowed.")).toBeVisible();
  });

  test("Explain and Run can both be open on the same row", async () => {
    const { screen } = await show(
      { explainable: true, runnable: true },
      {
        routes: (url) =>
          url.endsWith("/explain")
            ? json({ plan: ["Seq Scan"] })
            : json({ columns: ["id"], rows: [[9]] }),
      },
    );

    await screen.getByRole("button", { name: "Explain" }).click();
    await screen.getByRole("button", { name: "Run" }).click();

    await expect.element(screen.getByText("Seq Scan")).toBeVisible();
    await expect.element(screen.getByRole("cell", { name: "9" })).toBeVisible();
  });
});
