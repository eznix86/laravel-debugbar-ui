import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, openToMeasure, type Opened } from "~tests/browser/open.ts";
import { docks, settled, shadow, showTimeline } from "~tests/browser/timeline-view.ts";

afterEach(closeAll);

const body = (opened: Opened) => shadow(opened).querySelector(".dbb-body") as HTMLElement;

describe.each(docks)("the Timeline tab in the $name dock", ({ dock, width }) => {
  test("every name sits beside its bar", async () => {
    const opened = await showTimeline(false, "rust/demo", { dock, width });

    const stacked = [...shadow(opened).querySelectorAll(".dbb-tl-row:not(.dbb-tl-axis)")]
      .filter((row) => {
        const label = row.querySelector(".dbb-tl-label")!.getBoundingClientRect();
        const track = row.querySelector(".dbb-tl-track")!.getBoundingClientRect();
        return label.right > track.left + 0.5 || Math.abs(label.top - track.top) > 0.5;
      })
      .map((row) => row.querySelector(".dbb-tl-name")?.textContent);

    expect(stacked).toEqual([]);
  });

  test("the panel does not scroll sideways", async () => {
    const opened = await showTimeline(false, "rust/demo", { dock, width });

    const overflow = body(opened).scrollWidth - body(opened).clientWidth;

    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("the bars area is 420px wide at least", async () => {
    const opened = await showTimeline(false, "rust/demo", { dock, width });

    const track = shadow(opened).querySelector(".dbb-tl-axis .dbb-tl-track") as HTMLElement;

    expect(track.getBoundingClientRect().width).toBeGreaterThanOrEqual(419.5);
  });
});

describe.each([440, 280])("the Queries tab in the side dock %ipx wide", (width) => {
  const queries = { view: "open", tab: "queries", dock: "right", width };
  const buttons = (opened: Opened) => [
    ...shadow(opened).querySelectorAll<HTMLElement>(".dbb-table .dbb-actions .dbb-action"),
  ];

  test("does not scroll sideways", async () => {
    const opened = await openToMeasure({ record: "rust/orders" }, true, queries);
    await expect.poll(() => buttons(opened).length).toBeGreaterThanOrEqual(4);
    await settled(opened);

    const overflow = body(opened).scrollWidth - body(opened).clientWidth;

    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("keeps every button inside the bar", async () => {
    const opened = await openToMeasure({ record: "rust/orders" }, true, queries);
    await expect.poll(() => buttons(opened).length).toBeGreaterThanOrEqual(4);
    await settled(opened);
    const bar = shadow(opened).querySelector("#laravel-debugbar")!.getBoundingClientRect();

    const outside = buttons(opened).filter((button) => {
      const box = button.getBoundingClientRect();
      return box.left < bar.left || box.right > bar.right;
    });

    expect(outside.map((button) => button.textContent)).toEqual([]);
  });
});
