import { describe, expect, test } from "vite-plus/test";

import { axisTicks, niceStep, tickLabel } from "~/tabs/timeline/ticks.ts";

describe("the step between ticks", () => {
  test.each([
    [0.8, 1],
    [1.5, 2],
    [3, 5],
    [7, 10],
    [37, 50],
    [100, 100],
    [0.013, 0.02],
  ])("at least %f ms gives a step of %f ms", (minimum, step) => {
    expect(niceStep(minimum)).toBe(step);
  });
});

describe("the label of a tick", () => {
  test.each([
    [250, 50, "250ms"],
    [0.5, 0.5, "0.5ms"],
    [0.25, 0.05, "0.25ms"],
    [2000, 1000, "2s"],
    [1500, 500, "1500ms"],
    [2500, 500, "2500ms"],
    [4000, 2000, "4s"],
    [0, 20, "0ms"],
  ])("%f ms at step %f is %s", (value, step, label) => {
    expect(tickLabel(value, step)).toBe(label);
  });
});

describe("the axis", () => {
  test("a 200 ms request on 800 px has a tick every 20 ms", () => {
    const { ticks, step } = axisTicks(200, 800);

    expect(ticks).toHaveLength(11);
    expect(ticks[0]).toEqual({ at: 0, label: "0ms" });
    expect(ticks[10]).toEqual({ at: 100, label: "200ms" });
    expect(step).toBe(10);
  });

  test("a step that does not divide the total leaves no tick at the end", () => {
    const { ticks } = axisTicks(250, 800);

    expect(ticks.map((tick) => tick.label)).toEqual([
      "0ms",
      "50ms",
      "100ms",
      "150ms",
      "200ms",
      "250ms",
    ]);
  });

  test("a longer request gets ticks in seconds", () => {
    const { ticks } = axisTicks(4000, 400);

    expect(ticks.map((tick) => tick.label)).toEqual(["0s", "1s", "2s", "3s", "4s"]);
  });

  test("zooming in gives more ticks", () => {
    const narrow = axisTicks(200, 400).ticks.length;
    const wide = axisTicks(200, 3200).ticks.length;

    expect([narrow, wide]).toEqual([5, 41]);
  });
});
