import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll } from "~tests/browser/open.ts";
import { rowNames, shadow, showTimeline } from "~tests/browser/timeline-view.ts";

afterEach(closeAll);

describe("a collapsed row", () => {
  test("stays collapsed when the tab draws again", async () => {
    const opened = await showTimeline(true, "rust/demo");
    const all = rowNames(opened).length;
    await opened.bar.getByRole("button", { name: "Collapse Handler" }).click();
    await expect.poll(() => rowNames(opened).length).toBeLessThan(all);
    const collapsed = rowNames(opened).length;
    const settings = opened.bar.getByRole("button", { name: "Settings" });
    await settings.click();
    await expect.poll(() => shadow(opened).querySelector(".dbb-timeline")).toBeNull();

    await settings.click();

    await expect.poll(() => rowNames(opened).length).toBe(collapsed);
    await expect.element(opened.bar.getByRole("button", { name: "Expand Handler" })).toBeVisible();
  });

  test("is open in another request", async () => {
    const opened = await showTimeline(true, "rust/orders");
    await opened.bar.getByRole("button", { name: "Collapse Handler" }).click();
    await expect.element(opened.bar.getByRole("button", { name: "Expand Handler" })).toBeVisible();
    await opened.bar.getByRole("button", { name: /^Request GET \/orders/ }).click();

    await opened.bar.getByRole("option", { name: /support\/orders\/1042/ }).click();

    await expect
      .element(opened.bar.getByRole("button", { name: "Collapse Handler" }))
      .toBeVisible();
  });
});
