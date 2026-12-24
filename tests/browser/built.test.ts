import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, type Opened } from "~tests/browser/open.ts";
import { openBuilt } from "~tests/browser/open-built.ts";

afterEach(closeAll);

const fonts = ["font-family", "font-size", "font-weight", "color", "background-color"];

describe("the built bar", () => {
  test("starts without a page error", async () => {
    const opened = await openBuilt();

    await expect.element(opened.bar.getByRole("button", { name: /^Views/ })).toBeVisible();
    expect(opened.window.__errors).toEqual([]);
  });

  test("shows nothing of the annotation layer at start", async () => {
    const opened = await openBuilt();

    await expect.element(opened.bar.getByRole("button", { name: /^Views/ })).toBeVisible();
    const layer = opened.root.querySelector("#dbb-annotations") as HTMLElement;
    const parts = [
      ...layer.querySelectorAll<HTMLElement>(".dbb-outline, .dbb-outline-label, .dbb-popup"),
    ];
    expect(parts.map((part) => part.checkVisibility())).toEqual([false, false]);
    expect(layer.querySelectorAll("button")).toHaveLength(0);
  });

  test("opens the Views tab and shows a row", async () => {
    const opened = await openBuilt();

    await opened.bar.getByRole("button", { name: /^Views/ }).click();

    await expect.element(opened.bar.getByText("orders.index")).toBeVisible();
  });

  test("keeps its font and colors on the aggressive host page", async () => {
    const plain = await openBuilt({ pointer: "ignored" });
    const aggressive = await openBuilt({ host: "aggressive", pointer: "ignored" });
    for (const opened of [plain, aggressive])
      await expect.poll(() => opened.root.querySelector(".dbb-badge")).not.toBeNull();
    const read = (opened: Opened) =>
      [".dbb-brand", ".dbb-tab", ".dbb-badge"].map((selector) => {
        const computed = opened.window.getComputedStyle(
          opened.root.querySelector(`#laravel-debugbar ${selector}`) as Element,
        );
        return fonts.map((name) => computed.getPropertyValue(name));
      });

    const styles = read(aggressive);

    expect(styles).toEqual(read(plain));
  });
});
