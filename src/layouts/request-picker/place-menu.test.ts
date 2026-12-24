import { describe, expect, test } from "vite-plus/test";

import { placeMenu, samePlacement } from "~/layouts/request-picker/place-menu.ts";

describe("placing the menu", () => {
  test("a bottom bar opens the menu above when there is room", () => {
    const placement = placeMenu({ top: 600, bottom: 640 }, 700, "bottom");

    expect(placement).toEqual({ below: false, maxHeight: 584 });
  });

  test("a bottom bar opens the menu below when above is too small", () => {
    const placement = placeMenu({ top: 100, bottom: 140 }, 700, "bottom");

    expect(placement).toEqual({ below: true, maxHeight: 544 });
  });

  test("a side bar opens the menu below when there is room", () => {
    const placement = placeMenu({ top: 100, bottom: 140 }, 700, "left");

    expect(placement).toEqual({ below: true, maxHeight: 544 });
  });

  test("a side bar opens the menu above when below is small and above is larger", () => {
    const placement = placeMenu({ top: 400, bottom: 640 }, 700, "right");

    expect(placement).toEqual({ below: false, maxHeight: 384 });
  });

  test("the menu is never shorter than 120 pixels", () => {
    const placement = placeMenu({ top: 50, bottom: 90 }, 120, "bottom");

    expect(placement.maxHeight).toBe(120);
  });

  test("the same placement is recognised, a missing one is not", () => {
    const placement = { below: true, maxHeight: 200 };

    expect([samePlacement(placement, { ...placement }), samePlacement(null, placement)]).toEqual([
      true,
      false,
    ]);
  });
});
