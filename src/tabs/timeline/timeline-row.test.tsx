import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { requestItem } from "~/tabs/timeline/build-items.ts";
import { createExternal } from "~/tabs/timeline/external.ts";
import { TimelineRow } from "~/tabs/timeline/timeline-row.tsx";
import type { TimelineItem } from "~/tabs/timeline/timeline-item.ts";
import { buildTree, flattenTree } from "~/tabs/timeline/tree.ts";
import { aRecord, barWith } from "~/testing/bar.tsx";

const child = (extra: Partial<TimelineItem> = {}): TimelineItem => ({
  label: "Cache",
  detail: "hit · redis",
  start_ms: 10,
  duration_ms: 20,
  kind: "cache",
  params: [],
  ...extra,
});

type Options = {
  slowest?: boolean;
  closed?: string[];
  inLabel?: string[];
  pick?: number;
  children?: TimelineItem[];
};

async function show(item: TimelineItem, options: Options = {}) {
  const request = requestItem(aRecord([], { duration_ms: 100, route: "/orders" }));
  const nested = (options.children ?? []).map((entry) => ({ ...entry, parent: item }));
  const tree = buildTree(request, [item, ...nested]);
  const rows = flattenTree(tree, 1, new Set(options.closed ?? []));
  const row = rows[options.pick ?? 1];
  const { wrapper, store } = barWith({ record: aRecord() });
  const screen = await render(
    <TimelineRow
      row={row}
      total={100}
      slowest={options.slowest ?? false}
      inLabel={createExternal<ReadonlySet<string>>(new Set(options.inLabel ?? []))}
    />,
    { wrapper },
  );
  return { screen, store };
}

describe("a timeline row", () => {
  test("shows the kind, the name, the detail and the duration", async () => {
    const { screen } = await show(child());

    await expect.element(screen.getByText("Cache", { exact: true }).first()).toBeVisible();
    await expect.element(screen.getByText("hit · redis")).toBeVisible();
    await expect.element(screen.getByText("20ms", { exact: true })).toBeVisible();
  });

  test("shows its share of the request", async () => {
    const { screen } = await show(child());

    await expect.element(screen.getByText("20%")).toBeVisible();
  });

  test("shows the driver next to the detail", async () => {
    const { screen } = await show(child({ driver: "smtp" }));

    await expect.element(screen.getByText("smtp")).toBeVisible();
  });

  test("the request row shows its method and status", async () => {
    const { screen } = await show(child(), { pick: 0 });

    await expect.element(screen.getByText("GET")).toBeVisible();
    await expect.element(screen.getByText("200")).toBeVisible();
    await expect.element(screen.getByText("Request", { exact: true }).first()).toBeVisible();
  });

  test("shows the tokens of a model call", async () => {
    const { screen } = await show(child({ kind: "model", label: "gpt", tokens: 1500 }));

    await expect.element(screen.getByText("· 1.5K tok")).toBeVisible();
  });

  test("shows the self time of a node with children", async () => {
    const { screen } = await show(child({ start_ms: 0, duration_ms: 40 }), {
      children: [child({ label: "Inner", start_ms: 0, duration_ms: 10 })],
    });

    await expect.element(screen.getByText("self 30ms")).toBeVisible();
  });

  test("marks the slowest row", async () => {
    const { screen } = await show(child(), { slowest: true });

    await expect.element(screen.getByText("Slowest")).toBeVisible();
  });

  test("a dot has no duration and no share", async () => {
    const { screen } = await show(child({ dot: true, duration_ms: 0 }));

    await expect.element(screen.getByText("20%")).not.toBeInTheDocument();
    await expect.element(screen.getByText("0.00ms")).not.toBeInTheDocument();
  });

  test("a row without children has no toggle", async () => {
    const { screen } = await show(child());

    await expect.element(screen.getByRole("button")).not.toBeInTheDocument();
  });

  test("a row with children has an open toggle named after it", async () => {
    const { screen } = await show(child({ start_ms: 0, duration_ms: 40 }), {
      children: [child({ label: "Inner", start_ms: 0, duration_ms: 10 })],
    });

    await expect
      .element(screen.getByRole("button", { name: "Collapse Cache" }))
      .toHaveAttribute("aria-expanded", "true");
  });

  test("a closed row says Expand", async () => {
    const { screen } = await show(child({ start_ms: 0, duration_ms: 40 }), {
      children: [child({ label: "Inner", start_ms: 0, duration_ms: 10 })],
      closed: ["1:1"],
    });

    await expect
      .element(screen.getByRole("button", { name: "Expand Cache" }))
      .toHaveAttribute("aria-expanded", "false");
  });

  test("a row that took the place of the duration in the name column shows it there", async () => {
    const { screen } = await show(child(), { inLabel: ["1:1"] });

    const label = screen.container.querySelector(".dbb-tl-label");

    expect(label?.textContent).toContain("20ms");
  });

  test("a row can be reached by keyboard", async () => {
    const { screen } = await show(child());

    const row = screen.container.querySelector("[data-row]") as HTMLElement;

    expect(row.tabIndex).toBe(0);
  });

  test("shows a failed item as failed", async () => {
    const { screen } = await show(child({ error: "boom" }));

    expect(screen.container.querySelector(".is-failed")).not.toBeNull();
  });
});
