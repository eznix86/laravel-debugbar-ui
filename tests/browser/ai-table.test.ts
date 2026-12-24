import { afterEach, expect, test } from "vite-plus/test";

import { closeAll, openToMeasure } from "~tests/browser/open.ts";
import { shadow } from "~tests/browser/timeline-view.ts";

afterEach(closeAll);

test.each([
  ["narrow", { dock: "right", width: 420 }],
  ["wide", {}],
])("a %s AI tab shows every number inside the bar", async (_, saved) => {
  const opened = await openToMeasure({ record: "ai" }, true, {
    view: "open",
    tab: "ai",
    height: 600,
    ...saved,
  });
  await expect
    .poll(() => shadow(opened).querySelectorAll(".dbb-ai-calls tbody tr").length, { timeout: 8000 })
    .toBe(5);

  const table = shadow(opened).querySelector(".dbb-ai-calls")!;
  const edge = table.parentElement!.getBoundingClientRect().right;
  const outside = [...table.querySelectorAll("th, td")].filter(
    (cell) => cell.getBoundingClientRect().right > edge + 0.5,
  );

  expect(outside).toEqual([]);
});
