import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { HistoryRow } from "~/layouts/request-picker/history-row.tsx";
import type { HistoryItem } from "~/layouts/request-picker/history-items.ts";
import { barWith } from "~/testing/bar.tsx";

const item = (extra: Partial<Extract<HistoryItem, { loading?: false }>> = {}): HistoryItem => ({
  id: 7,
  method: "GET",
  uri: "/orders",
  status: 200,
  duration_ms: 41,
  ...extra,
});

async function show(
  row: HistoryItem,
  options = {},
  selected = false,
  onChoose: (id: number) => void = () => {},
) {
  const { wrapper } = barWith(options);
  return render(
    <div role="listbox" aria-label="History">
      <HistoryRow item={row} active={false} selected={selected} onChoose={onChoose} />
    </div>,
    { wrapper },
  );
}

describe("a history row", () => {
  test("is an option that shows the status, method and address", async () => {
    const screen = await show(item());

    await expect.element(screen.getByRole("option")).toHaveTextContent("200GET/orders41ms");
  });

  test("shows the clock time when the record has one", async () => {
    const screen = await show(item({ time_ms: Date.UTC(2023, 10, 15, 12, 30, 45) }));

    expect(screen.getByRole("option").element().textContent).toMatch(/:\d\d:\d\d$/);
  });

  test("reports its id when clicked", async () => {
    const chosen: number[] = [];
    const screen = await show(item(), {}, false, (id) => void chosen.push(id));

    await screen.getByRole("option").click();

    expect(chosen).toEqual([7]);
  });

  test("the selected row says so", async () => {
    const screen = await show(item(), {}, true);

    await expect.element(screen.getByRole("option")).toHaveAttribute("aria-selected", "true");
  });

  test("a row that is not selected says so", async () => {
    const screen = await show(item());

    await expect.element(screen.getByRole("option")).toHaveAttribute("aria-selected", "false");
  });

  test("shows the number of exceptions and queries as badges", async () => {
    const screen = await show(item({ exceptions: 2, queries: 5 }));

    await expect.element(screen.getByTitle("Exceptions")).toHaveTextContent("2 err");
    await expect.element(screen.getByTitle("Queries")).toHaveTextContent("5 sql");
  });

  test("shows no badge for zero exceptions and zero queries", async () => {
    const screen = await show(item({ exceptions: 0, queries: 0 }));

    await expect.element(screen.getByTitle("Queries")).not.toBeInTheDocument();
    await expect.element(screen.getByTitle("Exceptions")).not.toBeInTheDocument();
  });

  test("marks a request the page was redirected from", async () => {
    const screen = await show(item(), { boot: { stacked: [7] } });

    await expect.element(screen.getByTitle("Redirected to this page")).toBeVisible();
  });

  test("a request still loading says so", async () => {
    const screen = await show({ id: 7, loading: true });

    await expect.element(screen.getByRole("option")).toHaveTextContent("Loading…");
  });

  test("the title names the id, method and address", async () => {
    const screen = await show(item({ ip: "10.0.0.1" }));

    await expect
      .element(screen.getByTitle("#7 GET /orders from 10.0.0.1"))
      .toHaveTextContent("/orders");
  });

  test("an address with markup is shown as text", async () => {
    const screen = await show(item({ uri: "/<img src=x onerror=alert(1)>" }));

    expect(screen.container.querySelector("img")).toBeNull();
    await expect.element(screen.getByText("/<img src=x onerror=alert(1)>")).toBeVisible();
  });
});
