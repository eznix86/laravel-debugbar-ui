import { afterEach, describe, expect, test } from "vite-plus/test";

import { bootFor, createFakeApi } from "~/dev/fake-api.ts";
import { hostCss, hostPage } from "~/dev/hosts.ts";
import { closeAll, type Opened } from "~tests/browser/open.ts";
import { page } from "vite-plus/test/browser";

afterEach(closeAll);

const fonts = ["font-family", "font-size", "font-weight", "color", "background-color"];

async function openBuilt(
  host: "plain" | "aggressive",
  pointer: "live" | "ignored" = "live",
): Promise<Opened> {
  localStorage.clear();
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;top:0;left:0;width:1800px;height:900px;border:0";
  if (pointer === "ignored") frame.style.pointerEvents = "none";
  frame.src = "/index.html?bar=off&record=rust/orders";
  document.body.append(frame);
  await new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
  const win = frame.contentWindow as Opened["window"];
  win.fetch = createFakeApi("rust/orders", "ok", win.fetch.bind(win), location.origin);
  win.document.open();
  win.document.write(`<!doctype html><html><head>
    <script>window.__errors = []; addEventListener("error", (e) => window.__errors.push(e.message));</script>
    <style>${hostCss[host]}</style>
    <link rel="stylesheet" href="/dist/debugbar.css?direct">
    <script>window.__debugbar = ${JSON.stringify(bootFor("rust/orders"))};</script>
    <script src="/dist/debugbar.js" defer></script>
    </head><body>${hostPage}</body></html>`);
  win.document.close();
  await expect
    .poll(
      () =>
        win.document
          .querySelector("laravel-debugbar")
          ?.shadowRoot?.querySelector("#laravel-debugbar") ?? null,
      { timeout: 8000 },
    )
    .not.toBeNull();
  await expect
    .poll(
      () =>
        win.document.querySelector("laravel-debugbar")?.shadowRoot?.querySelector(".dbb-tab") ??
        null,
    )
    .not.toBeNull();
  return {
    window: win,
    document: win.document,
    get root() {
      return win.document.querySelector("laravel-debugbar")!.shadowRoot as ShadowRoot;
    },
    bar: page.frameLocator(page.elementLocator(frame)),
  };
}

describe("the built bar", () => {
  test("starts without a page error", async () => {
    const opened = await openBuilt("plain");

    await expect.element(opened.bar.getByRole("button", { name: /^Views/ })).toBeVisible();
    expect(opened.window.__errors).toEqual([]);
  });

  test("shows nothing of the annotation layer at start", async () => {
    const opened = await openBuilt("plain");

    await expect.element(opened.bar.getByRole("button", { name: /^Views/ })).toBeVisible();
    const layer = opened.root.querySelector("#dbb-annotations") as HTMLElement;
    const parts = [
      ...layer.querySelectorAll<HTMLElement>(".dbb-outline, .dbb-outline-label, .dbb-popup"),
    ];
    expect(parts.map((part) => part.checkVisibility())).toEqual([false, false]);
    expect(layer.querySelectorAll("button")).toHaveLength(0);
  });

  test("opens the Views tab and shows a row", async () => {
    const opened = await openBuilt("plain");

    await opened.bar.getByRole("button", { name: /^Views/ }).click();

    await expect.element(opened.bar.getByText("orders.index")).toBeVisible();
  });

  test("keeps its font and colors on the aggressive host page", async () => {
    const plain = await openBuilt("plain", "ignored");
    const aggressive = await openBuilt("aggressive", "ignored");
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
