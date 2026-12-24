import { describe, expect, test } from "vite-plus/test";

import {
  clampNames,
  keyNames,
  namesMax,
  placeTip,
  zoomedScroll,
} from "~/tabs/timeline/layout-math.ts";

describe("the width of the name column", () => {
  test.each([
    [100, 600, 160],
    [300.4, 600, 300],
    [900, 600, 600],
  ])("%f px with a limit of %i px becomes %i px", (width, max, expected) => {
    expect(clampNames(width, max)).toBe(expected);
  });

  test("the limit is half of the timeline, and never under 160 px", () => {
    expect([namesMax(1000), namesMax(200)]).toEqual([500, 160]);
  });

  test.each([
    ["ArrowRight", 200, false, 216],
    ["ArrowLeft", 200, false, 184],
    ["ArrowRight", 200, true, 264],
    ["ArrowLeft", 200, true, 136],
    ["Home", 300, false, 160],
    ["End", 300, false, 500],
  ])("%s at %i px (shift %s) asks for %i px", (key, current, wide, expected) => {
    expect(keyNames(key, current, 500, wide)).toBe(expected);
  });

  test("another key asks for nothing", () => {
    expect(keyNames("a", 200, 500, false)).toBeNull();
  });
});

describe("keeping the centre when zooming", () => {
  test("zooming from 1x to 2x on the middle keeps the middle", () => {
    const left = zoomedScroll(
      { scrollLeft: 0, visible: 800, width: 800 },
      { visible: 800, width: 1600 },
    );

    expect(left).toBe(400);
  });

  test("zooming in on a scrolled view keeps the centre in the same place", () => {
    const left = zoomedScroll(
      { scrollLeft: 1000, visible: 800, width: 3200 },
      { visible: 800, width: 6400 },
    );

    expect(left).toBe(2400);
  });

  test("zooming out from the start stays at the start", () => {
    const left = zoomedScroll(
      { scrollLeft: 0, visible: 800, width: 3200 },
      { visible: 800, width: 1600 },
    );

    expect(left).toBe(-200);
  });
});

describe("the place of the tooltip", () => {
  const viewport = { width: 1200, height: 700 };

  test("sits under the bar, at the left of the bar", () => {
    const place = placeTip(
      { left: 400, top: 300, bottom: 310 },
      { width: 200, height: 80 },
      100,
      viewport,
    );

    expect(place).toEqual({ left: 400, top: 316 });
  });

  test("never starts left of the name column", () => {
    const place = placeTip(
      { left: 50, top: 300, bottom: 310 },
      { width: 200, height: 80 },
      250,
      viewport,
    );

    expect(place.left).toBe(250);
  });

  test("stays inside the window on the right", () => {
    const place = placeTip(
      { left: 1150, top: 300, bottom: 310 },
      { width: 200, height: 80 },
      100,
      viewport,
    );

    expect(place.left).toBe(1000 - 8);
  });

  test("goes above the bar when there is no room below", () => {
    const place = placeTip(
      { left: 400, top: 650, bottom: 660 },
      { width: 200, height: 80 },
      100,
      viewport,
    );

    expect(place.top).toBe(650 - 80 - 6);
  });
});
