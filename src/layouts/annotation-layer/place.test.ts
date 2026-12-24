import { describe, expect, test } from "vite-plus/test";

import { layerArea, placeLabel, placePin, placePopup } from "~/layouts/annotation-layer/place.ts";

const viewport = { width: 1280, height: 720 };
const bar = { width: 440, height: 360 };

describe("the area free of the bar", () => {
  test("a bottom bar takes its height from the bottom", () => {
    expect(layerArea("open", "bottom", bar, viewport)).toEqual({
      left: 8,
      right: 1272,
      top: 8,
      bottom: 352,
    });
  });

  test("a left bar takes its width from the left", () => {
    expect(layerArea("open", "left", bar, viewport)).toEqual({
      left: 448,
      right: 1272,
      top: 8,
      bottom: 712,
    });
  });

  test("a right bar takes its width from the right", () => {
    expect(layerArea("open", "right", bar, viewport)).toEqual({
      left: 8,
      right: 832,
      top: 8,
      bottom: 712,
    });
  });

  test("a minimized bar takes nothing", () => {
    expect(layerArea("minimized", "bottom", bar, viewport)).toEqual({
      left: 8,
      right: 1272,
      top: 8,
      bottom: 712,
    });
  });
});

describe("the label of the outline", () => {
  const label = { width: 100, height: 16 };
  const box = (left: number, top: number) => ({ left, top, right: left + 50, bottom: top + 30 });

  test("sits above the element", () => {
    expect(placeLabel(box(200, 100), label, 1280)).toEqual({ left: 200, top: 80 });
  });

  test("goes below the element when there is no room above", () => {
    expect(placeLabel(box(200, 10), label, 1280)).toEqual({ left: 200, top: 44 });
  });

  test("stays 4 px from the left edge", () => {
    expect(placeLabel(box(-30, 100), label, 1280).left).toBe(4);
  });

  test("stays inside the right edge", () => {
    expect(placeLabel(box(1250, 100), label, 1280).left).toBe(1176);
  });
});

describe("the note popup", () => {
  const area = { left: 8, right: 1272, top: 8, bottom: 352 };
  const popup = { width: 320, height: 160 };
  const box = (left: number, top: number, bottom = top + 30) => ({
    left,
    top,
    right: left + 100,
    bottom,
  });

  test("opens below the element", () => {
    expect(placePopup(box(100, 50), popup, area)).toEqual({ left: 100, top: 88 });
  });

  test("opens above the element when the space below is too small", () => {
    expect(placePopup(box(100, 300), popup, area)).toEqual({ left: 100, top: 132 });
  });

  test("is pushed up to fit when there is no room above either", () => {
    expect(placePopup(box(100, 150, 340), popup, area)).toEqual({ left: 100, top: 192 });
  });

  test("is pushed in from the right edge", () => {
    expect(placePopup(box(1200, 50), popup, area).left).toBe(952);
  });

  test("is pushed in from the left edge", () => {
    expect(placePopup(box(-50, 50), popup, area).left).toBe(8);
  });
});

describe("a pin", () => {
  const area = { left: 8, right: 1272, top: 8, bottom: 352 };
  const rect = (left: number, top: number, width = 100, height = 30) => ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
  });

  test("sits at the top right corner of the element", () => {
    expect(placePin(rect(100, 50), area)).toEqual({ left: 200, top: 50, hidden: false });
  });

  test("stays inside the right edge of the area", () => {
    expect(placePin(rect(1200, 50, 300), area).left).toBe(1272);
  });

  test("stays on screen when the element starts above it", () => {
    expect(placePin(rect(100, -20), area).top).toBe(0);
  });

  test.each([
    ["has no size", rect(100, 50, 0, 0)],
    ["has no width", rect(100, 50, 0, 30)],
    ["has no height", rect(100, 50, 100, 0)],
    ["is above the screen", rect(100, -100)],
    ["is below the area", rect(100, 400)],
    ["is left of the area", rect(-200, 50)],
    ["is right of the area", rect(1300, 50)],
  ])("is hidden when the element %s", (_name, box) => {
    expect(placePin(box, area).hidden).toBe(true);
  });
});
