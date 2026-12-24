import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, type Opened } from "~tests/browser/open.ts";
import {
  namesWidth,
  scroller,
  settled,
  shadow,
  showTimeline,
} from "~tests/browser/timeline-view.ts";

afterEach(closeAll);

const track = (opened: Opened) =>
  shadow(opened).querySelector(".dbb-tl-axis .dbb-tl-track")!.getBoundingClientRect();

const names = (opened: Opened) =>
  shadow(opened).querySelector(".dbb-tl-axis .dbb-tl-label")!.getBoundingClientRect();

async function drag(opened: Opened, by: number, grows = by) {
  const handle = shadow(opened).querySelector(".dbb-tl-handle") as HTMLElement;
  const win = opened.window as unknown as typeof globalThis;
  const width = namesWidth(opened);
  const fire = (type: string, clientX: number) =>
    handle.dispatchEvent(
      new win.PointerEvent(type, { pointerId: 1, button: 0, clientX, bubbles: true }),
    );
  fire("pointerdown", 500);
  fire("pointermove", 500 + by / 2);
  await settled(opened);
  fire("pointermove", 500 + by);
  await settled(opened);
  fire("pointerup", 500 + by);
  await expect.poll(() => namesWidth(opened)).toBeCloseTo(width + grows, 0);
  await settled(opened);
}

describe.each([1, 4])("dragging the names column at zoom %ix", (zoom) => {
  test("wider keeps the timeline in place and in size", async () => {
    const opened = await showTimeline(true, "rust/orders", { zoom });
    const before = track(opened);

    await drag(opened, 120);

    expect(track(opened).width).toBeCloseTo(before.width, 0);
    expect(Math.abs(track(opened).left - before.left)).toBeLessThanOrEqual(1);
  });
});

test("the names column stops at its original width when it is dragged narrower", async () => {
  const opened = await showTimeline(true, "rust/orders");
  const before = names(opened).width;

  await drag(opened, -80, 0);

  expect(names(opened).width).toBeCloseTo(before, 0);
});

test("a wide names column slides over the start of the timeline", async () => {
  const opened = await showTimeline(true, "rust/orders");

  await drag(opened, 120);

  expect(names(opened).right).toBeGreaterThan(track(opened).left + 100);
});

test("0ms can still be reached when the names column is wide", async () => {
  const opened = await showTimeline(true, "rust/orders");
  await drag(opened, 120);

  scroller(opened).scrollLeft = 0;

  await expect.poll(() => track(opened).left - names(opened).right).toBeCloseTo(12, 0);
});
