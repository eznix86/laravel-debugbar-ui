import { describe, expect, test } from "vite-plus/test";

import { edgeFits, placeTime } from "~/tabs/timeline/placement.ts";

const space = { left: 200, right: 1000 };
const base = { space, names: 200, edge: 1000, width: 60 };

describe("where the duration goes", () => {
  test("a bar with room on its right puts the time after it", () => {
    const place = placeTime({ ...base, box: { left: 300, right: 400 } });

    expect(place).toEqual({ side: "right", left: 206 });
  });

  test("a bar that reaches the end puts the time before it", () => {
    const place = placeTime({ ...base, box: { left: 600, right: 990 } });

    expect(place).toEqual({ side: "left", left: 600 - 200 - 6 - 60 });
  });

  test("a bar that fills the track has the time in the name column", () => {
    const place = placeTime({ ...base, box: { left: 200, right: 1000 } });

    expect(place).toEqual({ side: "name" });
  });

  test("a bar scrolled out on the left shows the time at the edge", () => {
    const place = placeTime({ ...base, names: 400, box: { left: 250, right: 399 } });

    expect(place).toEqual({ side: "before" });
  });

  test("a bar scrolled out on the right shows the time at the edge", () => {
    const place = placeTime({ ...base, edge: 800, box: { left: 801, right: 900 } });

    expect(place).toEqual({ side: "after" });
  });

  test("a bar that ends half a pixel inside the names still counts as before", () => {
    const place = placeTime({ ...base, box: { left: 100, right: 200.4 } });

    expect(place).toEqual({ side: "before" });
  });

  test("a bar cut by the edge of the window does not use the room past the edge", () => {
    const place = placeTime({ ...base, edge: 450, box: { left: 300, right: 420 } });

    expect(place).toEqual({ side: "left", left: 34 });
  });
});

describe("an edge mark", () => {
  test("fits when it is narrower than the visible track", () => {
    expect(edgeFits({ left: 200, right: 1000 }, 300, 900, 120)).toBe(true);
  });

  test("does not fit when the visible track is narrower", () => {
    expect(edgeFits({ left: 200, right: 1000 }, 300, 380, 120)).toBe(false);
  });
});
