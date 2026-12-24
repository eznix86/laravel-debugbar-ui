import { afterEach, describe, expect, test } from "vite-plus/test";

import { addNote } from "~tests/browser/annotate.ts";
import { closeAll, open, type Opened } from "~tests/browser/open.ts";

afterEach(closeAll);

function coverThePage(opened: Opened) {
  const overlay = opened.document.createElement("div");
  overlay.className = "laravel-error";
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:2147483647;background:#fff;pointer-events:auto";
  opened.document.body.prepend(overlay);
}

function centreOf(element: Element) {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function hitAt(opened: Opened, point: { x: number; y: number }) {
  const onPage = opened.document.elementFromPoint(point.x, point.y);
  const inside = (opened.root as ShadowRoot).elementFromPoint(point.x, point.y);
  return { onPage: onPage?.localName, inside };
}

describe("a full page error overlay with the highest z-index", () => {
  test("the bar stays above it", async () => {
    const opened = await open({ record: "rust/orders" });
    coverThePage(opened);
    const button = (opened.root as ShadowRoot).querySelector('[aria-label="Annotate"]') as Element;

    const hit = hitAt(opened, centreOf(button));

    expect(hit.onPage).toBe("laravel-debugbar");
    expect(hit.inside?.closest("#laravel-debugbar")).not.toBeNull();
  });

  test("an annotation pin stays above it", async () => {
    const opened = await open({ record: "rust/orders" });
    await addNote(opened, "Link is too small");
    coverThePage(opened);
    const pin = (opened.root as ShadowRoot).querySelector(".dbb-pin") as Element;

    const hit = hitAt(opened, centreOf(pin));

    expect(hit.onPage).toBe("laravel-debugbar");
    expect(hit.inside?.closest("#dbb-annotations")).not.toBeNull();
  });

  test("an annotation pin stays under the bar", async () => {
    const opened = await open({ record: "rust/orders" });
    await addNote(opened, "Link is too small");
    coverThePage(opened);
    const pin = (opened.root as ShadowRoot).querySelector(".dbb-pin") as HTMLElement;
    const at = centreOf((opened.root as ShadowRoot).querySelector('[aria-label="Annotate"]')!);

    pin.style.left = `${at.x}px`;
    pin.style.top = `${at.y}px`;

    const hit = hitAt(opened, at);
    expect(hit.inside?.closest("#laravel-debugbar")).not.toBeNull();
  });
});
