import { afterEach, expect, test } from "vite-plus/test";

import { closeAll } from "~tests/browser/open.ts";
import { rowNamed, shadow, showTimeline } from "~tests/browser/timeline-view.ts";

afterEach(closeAll);

test("the ring of a selected bar that starts at 0ms is not hidden by the names", async () => {
  const opened = await showTimeline(true, "rust/orders");
  const row = rowNamed(opened, "Request");

  row.click();

  await expect.poll(() => row.classList.contains("is-selected")).toBe(true);
  const bar = row.querySelector(".dbb-tl-bar") as HTMLElement;
  const ring = opened.window.getComputedStyle(bar);
  const ringLeft =
    bar.getBoundingClientRect().left -
    parseFloat(ring.outlineWidth) -
    parseFloat(ring.outlineOffset);
  const names = shadow(opened).querySelector(".dbb-tl-label")!.getBoundingClientRect().right;
  expect(ringLeft).toBeGreaterThan(names);
});
