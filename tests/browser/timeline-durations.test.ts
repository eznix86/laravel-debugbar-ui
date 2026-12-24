import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll } from "~tests/browser/open.ts";
import { scroller, settled, shadow, showTimeline } from "~tests/browser/timeline-view.ts";

afterEach(closeAll);

const places = [
  { dock: "bottom", width: 440 },
  { dock: "right", width: 280 },
];
const zooms = [1, 4, 8] as const;
const scrolls = [0, 300, 900];

const cases = places.flatMap((place) =>
  zooms.flatMap((zoom) => scrolls.map((scroll) => ({ ...place, zoom, scroll }))),
);

const shownTimes = (root: ShadowRoot) =>
  [...root.querySelectorAll<HTMLElement>(".dbb-tl-row[data-row]")].flatMap((row) =>
    [...row.querySelectorAll<HTMLElement>(".dbb-tl-track .dbb-tl-time, .dbb-tl-edge")]
      .filter((mark) => !mark.hidden && getComputedStyle(mark).visibility !== "hidden")
      .map((mark) => ({ row, mark })),
  );

async function show({ dock, width, zoom, scroll }: (typeof cases)[number]) {
  const opened = await showTimeline(false, "rust/demo", { dock, width, zoom });
  scroller(opened).scrollLeft = scroll;
  await settled(opened);
  const names = shadow(opened).querySelector(".dbb-tl-label")!.getBoundingClientRect().right;
  const room = scroller(opened).getBoundingClientRect().right - names;
  if (room >= 90) await expect.poll(() => shownTimes(shadow(opened)).length).toBeGreaterThan(0);
  return opened;
}

describe.each(cases)("a duration at $zoom x scrolled $scroll in the $dock dock $width", (place) => {
  test("never sits on its bar", async () => {
    const opened = await show(place);

    const onBar = shownTimes(shadow(opened))
      .filter(({ row, mark }) => {
        const text = mark.getBoundingClientRect();
        const bar = row.querySelector(".dbb-tl-bar")!.getBoundingClientRect();
        return text.left < bar.right - 0.5 && text.right > bar.left + 0.5;
      })
      .map(({ row }) => row.querySelector(".dbb-tl-name")?.textContent);

    expect(onBar).toEqual([]);
  });

  test("never sits under the name column or past the window", async () => {
    const opened = await show(place);
    const names = shadow(opened).querySelector(".dbb-tl-label")!.getBoundingClientRect().right;
    const edge = scroller(opened).getBoundingClientRect().right;

    const outside = shownTimes(shadow(opened))
      .filter(({ mark }) => {
        const text = mark.getBoundingClientRect();
        return text.left < names - 0.5 || text.right > edge + 0.5;
      })
      .map(({ row }) => row.querySelector(".dbb-tl-name")?.textContent);

    expect(outside).toEqual([]);
  });
});
