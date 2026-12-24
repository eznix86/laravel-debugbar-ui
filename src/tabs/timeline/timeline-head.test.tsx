import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { TimelineHead } from "~/tabs/timeline/timeline-head.tsx";
import type { Zoom } from "~/store/settings.ts";

function show(extra: { queriesHere?: boolean; zoom?: Zoom; onZoom?: (zoom: Zoom) => void } = {}) {
  return render(
    <TimelineHead
      kinds={["measure", "query"]}
      queriesHere={extra.queriesHere ?? true}
      zoom={extra.zoom ?? 1}
      onZoom={extra.onZoom ?? (() => {})}
    />,
  );
}

describe("the head of the timeline", () => {
  test("names each kind of item in the legend", async () => {
    const screen = await show();

    await expect.element(screen.getByText("Measure")).toBeVisible();
    await expect.element(screen.getByText("Query")).toBeVisible();
  });

  test("says queries are in the Queries tab when the timeline leaves them out", async () => {
    const screen = await show({ queriesHere: false });

    await expect.element(screen.getByText("Queries are in the Queries tab")).toBeVisible();
  });

  test("says nothing about it when the timeline shows the queries", async () => {
    const screen = await show({ queriesHere: true });

    await expect
      .element(screen.getByText("Queries are in the Queries tab"))
      .not.toBeInTheDocument();
  });

  test("has a zoom button for 1x, 2x, 4x and 8x", async () => {
    const screen = await show();

    const names = screen
      .getByRole("group", { name: "Timeline zoom" })
      .getByRole("button")
      .elements()
      .map((button) => button.textContent);

    expect(names).toEqual(["1x", "2x", "4x", "8x"]);
  });

  test("only the current zoom is pressed", async () => {
    const screen = await show({ zoom: 4 });

    await expect
      .element(screen.getByRole("button", { name: "4x" }))
      .toHaveAttribute("aria-pressed", "true");
    await expect
      .element(screen.getByRole("button", { name: "1x" }))
      .toHaveAttribute("aria-pressed", "false");
  });

  test("a click on a zoom button asks for that zoom", async () => {
    const asked: Zoom[] = [];
    const screen = await show({ onZoom: (zoom) => asked.push(zoom) });

    await screen.getByRole("button", { name: "8x" }).click();

    expect(asked).toEqual([8]);
  });
});
