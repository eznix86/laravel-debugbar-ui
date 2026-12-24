import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, type Opened } from "~tests/browser/open.ts";
import { openBuilt } from "~tests/browser/open-built.ts";

afterEach(closeAll);

const hostSheet = `<script>
  const own = new CSSStyleSheet();
  own.replaceSync("h1 { color: rgb(1, 2, 3); }");
  document.adoptedStyleSheets = [own];
</script>`;

const strictStyles = `<meta http-equiv="Content-Security-Policy" content="style-src 'self'; script-src 'self' 'unsafe-inline'">`;

const brandSize = (opened: Opened) =>
  opened.window
    .getComputedStyle(opened.root.querySelector("#laravel-debugbar .dbb-brand") as Element)
    .getPropertyValue("font-size");

describe("the built bar with no stylesheet link", () => {
  test("is styled", async () => {
    const opened = await openBuilt();

    expect(brandSize(opened)).toBe("12px");
  });

  test("has no link on the page", async () => {
    const opened = await openBuilt();

    expect(opened.document.querySelectorAll("link")).toHaveLength(0);
  });

  test("ignores an old link to debugbar.css", async () => {
    const opened = await openBuilt({
      head: '<link rel="stylesheet" href="/missing/debugbar.css">',
    });

    expect(brandSize(opened)).toBe("12px");
  });
});

describe("the host page", () => {
  test("keeps its own adopted sheet and gets one more", async () => {
    const opened = await openBuilt({ head: hostSheet });

    expect(opened.document.adoptedStyleSheets).toHaveLength(2);
  });

  test("keeps the style from its own adopted sheet", async () => {
    const opened = await openBuilt({ head: hostSheet });

    const color = opened.window.getComputedStyle(opened.document.querySelector("h1")!).color;

    expect(color).toBe("rgb(1, 2, 3)");
  });

  test("is not styled by the bar rules", async () => {
    const opened = await openBuilt({ body: '<div id="laravel-debugbar" class="dbb-tab"></div>' });

    const probe = opened.document.querySelector("body > #laravel-debugbar") as Element;

    expect(opened.window.getComputedStyle(probe).position).toBe("static");
  });

  test("gets the crosshair cursor while the bar picks an element", async () => {
    const opened = await openBuilt();

    await opened.bar.getByRole("button", { name: "Annotate" }).click();

    await expect
      .poll(() => opened.window.getComputedStyle(opened.document.querySelector("h1")!).cursor)
      .toBe("crosshair");
  });
});

describe("the built bar under a strict Content-Security-Policy", () => {
  test("is styled", async () => {
    const opened = await openBuilt({ head: strictStyles });

    expect(brandSize(opened)).toBe("12px");
  });

  test("raises no policy violation", async () => {
    const opened = await openBuilt({ head: strictStyles });

    await expect.element(opened.bar.getByRole("button", { name: /^Views/ })).toBeVisible();
    expect(opened.window.__violations).toEqual([]);
  });
});
