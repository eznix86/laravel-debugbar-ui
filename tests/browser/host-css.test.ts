import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, openToMeasure, type Opened } from "~tests/browser/open.ts";

afterEach(closeAll);

const properties = [
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-transform",
  "color",
  "background-color",
  "padding-top",
  "padding-left",
  "margin-top",
  "margin-left",
  "display",
  "position",
  "border-top-width",
  "border-top-style",
  "border-top-left-radius",
];

async function stylesOf(
  opened: Opened,
  selectors: string[],
  scopeOf = (o: Opened): ParentNode => o.root,
) {
  const scope = scopeOf(opened);
  for (const selector of selectors) {
    await expect.poll(() => scope.querySelector(selector), { timeout: 8000 }).not.toBeNull();
  }
  return selectors.map((selector) => {
    const element = scope.querySelector(selector) as Element;
    const computed = opened.window.getComputedStyle(element);
    return Object.fromEntries(properties.map((name) => [name, computed.getPropertyValue(name)]));
  });
}

const barParts = [
  "#laravel-debugbar",
  "#laravel-debugbar .dbb-brand",
  "#laravel-debugbar .dbb-tab",
  "#laravel-debugbar .dbb-badge",
  "#laravel-debugbar .dbb-icon",
];

const hostParts = [
  "html",
  "body",
  "h1",
  "p",
  "li",
  "td",
  "input",
  "main button",
  "main a",
  "#dev-menu select",
];

async function barStylesOn(page: string) {
  const plain = await openToMeasure({ record: "rust/support-order", page: "plain" });
  const expected = await stylesOf(plain, barParts);
  const hostile = await openToMeasure({ record: "rust/support-order", page });
  return { expected, styles: await stylesOf(hostile, barParts) };
}

describe("host page CSS does not change the bar", () => {
  test("the dark page", async () => {
    const { expected, styles } = await barStylesOn("dark");

    expect(styles).toEqual(expected);
  });

  test("the reset page keeps the padding of the icon buttons", async () => {
    const { expected, styles } = await barStylesOn("reset");

    expect(styles).toEqual(expected);
  });

  test("the aggressive page with !important rules leaves the bar as it is", async () => {
    const { expected, styles } = await barStylesOn("aggressive");

    expect(styles).toEqual(expected);
  });
});

describe("the bar does not change the host page", () => {
  test.each(["plain", "reset", "aggressive", "dark"])("the %s page", async (page) => {
    const without = await openToMeasure({ record: "rust/support-order", page, bar: "off" }, false);
    const expected = await stylesOf(without, hostParts, (o) => o.document);
    const withBar = await openToMeasure({ record: "rust/support-order", page });

    const styles = await stylesOf(withBar, hostParts, (o) => o.document);

    expect(styles).toEqual(expected);
  });
});
