import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll } from "~tests/browser/open.ts";
import { scroller, settled, shadow, showTimeline } from "~tests/browser/timeline-view.ts";

afterEach(closeAll);

type Shown = Awaited<ReturnType<typeof showTimeline>>;

const centre = (opened: Shown) => {
  const track = shadow(opened).querySelector(".dbb-tl-track")!.getBoundingClientRect();
  const label = shadow(opened).querySelector(".dbb-tl-label")!.getBoundingClientRect();
  const middle = (label.right + scroller(opened).getBoundingClientRect().right) / 2;
  return (middle - track.left) / track.width;
};

describe("the Timeline tab", () => {
  test("keeps the time at the centre when it zooms", async () => {
    const opened = await showTimeline(true, "rust/demo", { zoom: 4 });
    scroller(opened).scrollLeft = 700;
    await settled(opened);
    const before = centre(opened);

    await opened.bar.getByRole("button", { name: "8x" }).click();

    await expect.poll(() => Math.abs(centre(opened) - before)).toBeLessThan(0.005);
    expect(scroller(opened).scrollLeft).toBeGreaterThan(700);
  });

  test("keeps the sideways scroll when it draws again", async () => {
    const opened = await showTimeline(true, "rust/demo", { zoom: 8 });
    scroller(opened).scrollLeft = 1500;
    await settled(opened);
    const settings = opened.bar.getByRole("button", { name: "Settings" });
    await settings.click();
    await expect.poll(() => shadow(opened).querySelector(".dbb-timeline")).toBeNull();

    await settings.click();

    await expect.poll(() => scroller(opened)?.scrollLeft).toBe(1500);
  });
});
