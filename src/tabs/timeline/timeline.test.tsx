import { describe, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-preact";

import { TimelineTab } from "~/tabs/timeline/timeline.tsx";
import { aQuery, aRecord, barWith } from "~/testing/bar.tsx";
import { aSpan } from "~/testing/ai.ts";
import type { DebugRecord } from "~/types/record.ts";

const record = (extra: Partial<DebugRecord> = {}) =>
  aRecord([], {
    duration_ms: 100,
    route: "/orders",
    phases: [
      { kind: "middleware", detail: "auth", start_ms: 1, duration_ms: 4 },
      { kind: "handler", detail: "orders", start_ms: 5, duration_ms: 80, includes: ["auth"] },
    ],
    measures: [
      { label: "Render", start_ms: 10, duration_ms: 30 },
      { label: "Export", start_ms: 50, duration_ms: 20 },
    ],
    ...extra,
  });

async function show(extra: Partial<DebugRecord> = {}, queriesInTimeline = false) {
  const current = record(extra);
  const { wrapper, store } = barWith({
    record: current,
    sent: queriesInTimeline ? { timeline_queries: true } : {},
  });
  const screen = await render(<TimelineTab record={current} />, { wrapper });
  return { screen, store };
}

const rows = (screen: Awaited<ReturnType<typeof show>>["screen"]) =>
  screen.container.querySelectorAll(".dbb-tl-row[data-row]");

describe("the Timeline tab", () => {
  test("draws the request and each item as a row", async () => {
    const { screen } = await show();

    await expect.poll(() => rows(screen).length).toBe(5);
  });

  test("tells how many rows it has", async () => {
    const { screen } = await show();

    await expect.element(screen.getByText("5 rows")).toBeVisible();
  });

  test("says queries are in the Queries tab when the package keeps them there", async () => {
    const { screen } = await show({ queries: [aQuery()] });

    await expect.element(screen.getByText("Queries are in the Queries tab")).toBeVisible();
  });

  test("draws the queries as rows when the package says so", async () => {
    const { screen } = await show({ queries: [aQuery({ start_ms: 12, duration_ms: 3 })] }, true);

    await expect.poll(() => rows(screen).length).toBe(6);
  });

  test("a collapse button hides what is under its row, and expand brings it back", async () => {
    const { screen } = await show();

    await screen.getByRole("button", { name: "Collapse Handler" }).click();
    const closed = rows(screen).length;
    await screen.getByRole("button", { name: "Expand Handler" }).click();

    expect([closed, rows(screen).length]).toEqual([3, 5]);
  });

  test("a click on a row selects it, and a second click clears it", async () => {
    const { screen, store } = await show();
    const row = screen.getByText("Render").element().closest(".dbb-tl-row") as HTMLElement;

    await userEvent.click(row);
    const picked = store.state.timelineRow;
    await userEvent.click(row);

    expect([picked, store.state.timelineRow]).toEqual(["1:3", null]);
  });

  test("Escape clears the selected row", async () => {
    const { screen, store } = await show();
    const row = screen.getByText("Render").element().closest(".dbb-tl-row") as HTMLElement;
    await userEvent.click(row);

    await userEvent.keyboard("{Escape}");

    expect(store.state.timelineRow).toBeNull();
  });

  test("Escape pressed right after a click clears the selected row", async () => {
    const { screen, store } = await show();
    const row = screen.getByText("Render").element().closest(".dbb-tl-row") as HTMLElement;
    row.click();
    for (let turn = 0; turn < 5; turn++) await Promise.resolve();

    row.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

    expect(store.state.timelineRow).toBeNull();
  });

  test("Enter on a focused row selects it", async () => {
    const { screen, store } = await show();
    const row = screen.getByText("Export").element().closest(".dbb-tl-row") as HTMLElement;
    row.focus();

    await userEvent.keyboard("{Enter}");

    expect(store.state.timelineRow).toBe("1:4");
  });

  test("a zoom button saves the zoom", async () => {
    const { screen, store } = await show();

    await screen.getByRole("button", { name: "4x" }).click();

    expect(store.state.zoom).toBe(4);
  });

  test("the selected row is marked", async () => {
    const { screen, store } = await show();

    store.selectTimelineRow("1:3");

    await expect.poll(() => screen.container.querySelectorAll(".is-selected").length).toBe(1);
  });

  test("a focused row shows its tooltip", async () => {
    const { screen } = await show();
    (screen.getByText("Render").element().closest(".dbb-tl-row") as HTMLElement).focus();

    await expect.element(screen.getByRole("tooltip")).toBeVisible();
  });

  test("the tooltip goes when the focus leaves the row", async () => {
    const { screen } = await show();
    const row = screen.getByText("Render").element().closest(".dbb-tl-row") as HTMLElement;
    row.focus();
    await expect.element(screen.getByRole("tooltip")).toBeVisible();

    row.blur();

    await expect.element(screen.getByRole("tooltip", { includeHidden: true })).not.toBeVisible();
  });

  test("a record with nothing timed says so", async () => {
    const { screen } = await show({ phases: [], measures: [] });

    await expect.element(screen.getByText("No measures or timed activity.")).toBeVisible();
  });
});

describe("the timeline with media calls", () => {
  const media = ["embeddings", "classification", "image", "audio", "transcription"].map(
    (kind, index) => aSpan({ kind, name: `Call ${kind}`, start_ms: index * 10, duration_ms: 5 }),
  );

  test("the legend lists the model once for all the media kinds", async () => {
    const { screen } = await show({ ai: media });

    const legend = screen.container.querySelectorAll(".dbb-tl-legend .is-model");

    expect(legend.length).toBe(1);
  });

  test("each media row has an icon named after its kind", async () => {
    const { screen } = await show({ ai: media });

    await expect.element(screen.getByTitle("Transcription")).toBeInTheDocument();
    await expect.element(screen.getByTitle("Embeddings")).toBeInTheDocument();
  });
});
