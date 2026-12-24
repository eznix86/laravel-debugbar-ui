import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { createExternal } from "~/tabs/timeline/external.ts";
import type { TimelineItem } from "~/tabs/timeline/timeline-item.ts";
import { TimelineTip, type TipTarget } from "~/tabs/timeline/timeline-tip.tsx";
import { fill } from "~/testing/dom.ts";

const item = (extra: Partial<TimelineItem> = {}): TimelineItem => ({
  label: "Cache",
  detail: "hit · redis",
  start_ms: 3,
  duration_ms: 12,
  kind: "cache",
  params: [["key", "user:1"]],
  ...extra,
});

function row() {
  const element = document.createElement("div");
  fill(element, '<span class="dbb-tl-label"></span><div><span class="dbb-tl-bar"></span></div>');
  document.body.append(element);
  return element;
}

async function show(target: TipTarget | null) {
  const source = createExternal<TipTarget | null>(target);
  const screen = await render(<TimelineTip source={source} />);
  return { screen, source };
}

describe("the timeline tooltip", () => {
  test("is hidden when there is no target", async () => {
    const { screen } = await show(null);

    await expect
      .element(screen.getByRole("tooltip", { includeHidden: true }))
      .toHaveAttribute("hidden");
  });

  test("shows the name, the detail and the facts of an item", async () => {
    const { screen } = await show({ row: row(), item: item(), self: 5 });

    await expect.element(screen.getByRole("tooltip")).toBeVisible();
    await expect.element(screen.getByText("hit · redis")).toBeVisible();
    await expect.element(screen.getByText("Start")).toBeVisible();
    await expect.element(screen.getByText("3.00ms")).toBeVisible();
    await expect.element(screen.getByText("Self time")).toBeVisible();
    await expect.element(screen.getByText("user:1")).toBeVisible();
  });

  test("shows the SQL of a query instead of its name", async () => {
    const { screen } = await show({
      row: row(),
      item: item({ label: "Query", kind: "query", detail: "select 1", sql: "select 1" }),
      self: null,
    });

    await expect.element(screen.getByText("select")).toBeVisible();
    await expect.element(screen.getByText("Query", { exact: true })).not.toBeInTheDocument();
  });

  test("hides again when the target goes away", async () => {
    const { screen, source } = await show({ row: row(), item: item(), self: null });

    source.set(null);

    await expect.element(screen.getByRole("tooltip", { includeHidden: true })).not.toBeVisible();
  });

  test("shows an item that came from a record as text, never as an element", async () => {
    const { screen } = await show({
      row: row(),
      item: item({ detail: '<img src=x onerror="window.__pwned=true">' }),
      self: null,
    });

    expect(screen.container.querySelectorAll("img")).toHaveLength(0);
  });
});
