import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, open, openToMeasure } from "~tests/browser/open.ts";

afterEach(closeAll);

const timelineTab = { view: "open", tab: "timeline" };

const scroller = (root: ParentNode) => root.querySelector(".dbb-tl-scroll") as HTMLElement;
const rowOf = (root: ParentNode, name: string) =>
  [...root.querySelectorAll<HTMLElement>(".dbb-tl-row[data-row]")].find((row) =>
    row.querySelector(".dbb-tl-name")?.textContent?.includes(name),
  ) as HTMLElement;

describe.each(["plain", "dark", "aggressive"])("the Timeline tab on the %s page", (page) => {
  test("draws a bar for the handler that starts after the middleware", async () => {
    const opened = await openToMeasure({ record: "rust/orders", page }, true, timelineTab);
    await expect.poll(() => rowOf(opened.root, "Handler")).toBeTruthy();

    const handler = rowOf(opened.root, "Handler").querySelector(".dbb-tl-bar") as HTMLElement;
    const middleware = rowOf(opened.root, "Middleware").querySelector(".dbb-tl-bar") as HTMLElement;

    expect(handler.getBoundingClientRect().left).toBeGreaterThan(
      middleware.getBoundingClientRect().left,
    );
  });

  test("draws an axis that starts at 0ms", async () => {
    const opened = await open({ record: "rust/orders", page }, true, timelineTab);

    await expect.element(opened.bar.getByText("0ms", { exact: true })).toBeVisible();
  });

  test("zoom 8x makes the track eight times wider", async () => {
    const opened = await open({ record: "rust/orders", page }, true, timelineTab);
    const width = () =>
      (opened.root as ShadowRoot)
        .querySelector(".dbb-tl-axis .dbb-tl-track")
        ?.getBoundingClientRect().width ?? 0;
    await expect.poll(width).toBeGreaterThan(0);
    const before = width();

    await opened.bar.getByRole("button", { name: "8x" }).click();

    await expect.poll(() => Math.round(width() / before)).toBe(8);
  });

  test("a click on a row marks it selected", async () => {
    const opened = await open({ record: "rust/orders", page }, true, timelineTab);
    await expect.poll(() => rowOf(opened.root, "Handler")).toBeTruthy();

    rowOf(opened.root, "Handler").click();

    await expect
      .poll(() => (opened.root as ShadowRoot).querySelectorAll(".dbb-tl-row.is-selected").length)
      .toBe(1);
  });

  test("raises no error", async () => {
    const opened = await open({ record: "rust/orders", page }, true, timelineTab);
    await opened.bar.getByRole("button", { name: "4x" }).click();

    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(opened.window.__errors).toEqual([]);
  });
});

describe("the time of a row", () => {
  test("goes into the name column when the bar fills the track", async () => {
    const opened = await openToMeasure({ record: "rust/orders" }, true, timelineTab);

    await expect
      .poll(() => rowOf(opened.root, "Request")?.querySelector(".dbb-tl-label .dbb-tl-time"))
      .not.toBeNull();
  });

  test("shows at the edge when its bar is scrolled out on the left", async () => {
    const opened = await open({ record: "rust/orders" }, true, timelineTab);
    await opened.bar.getByRole("button", { name: "8x" }).click();

    await expect.poll(() => scroller(opened.root).scrollWidth).toBeGreaterThan(3000);
    scroller(opened.root).scrollLeft = 2500;

    await expect
      .poll(() => opened.root.querySelectorAll(".dbb-tl-edge.is-left:not([hidden])").length)
      .toBeGreaterThan(0);
  });
});

describe("the name column", () => {
  test("takes the width that was saved", async () => {
    const opened = await openToMeasure({ record: "rust/orders" }, true, {
      ...timelineTab,
      timelineNames: 340,
    });

    await expect
      .poll(() =>
        Math.round(
          (opened.root as ShadowRoot)
            .querySelector(".dbb-tl-axis .dbb-tl-label")
            ?.getBoundingClientRect().width ?? 0,
        ),
      )
      .toBe(340);
  });

  test("a double click on its handle brings the default width back", async () => {
    const opened = await open({ record: "rust/orders" }, true, {
      ...timelineTab,
      timelineNames: 340,
    });
    const width = () =>
      Math.round(
        (opened.root as ShadowRoot)
          .querySelector(".dbb-tl-axis .dbb-tl-label")
          ?.getBoundingClientRect().width ?? 0,
      );
    await expect.poll(width).toBe(340);

    (opened.root as ShadowRoot)
      .querySelector(".dbb-tl-handle")
      ?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

    await expect.poll(width).not.toBe(340);
  });
});

describe("the Timeline tab with 500 queries", () => {
  test("draws a row for the request, each query and each other item", async () => {
    const opened = await open({ record: "many-queries" }, true, {
      ...timelineTab,
    });

    await expect
      .poll(() => scroller(opened.root).querySelectorAll(".dbb-tl-row[data-row]").length, {
        timeout: 8000,
      })
      .toBe(506);
  });
});
