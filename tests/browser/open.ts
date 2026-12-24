import { expect } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

export type Opened = {
  window: Window & typeof globalThis & { __errors: string[]; __pwned?: boolean };
  document: Document;
  root: ParentNode;
  bar: ReturnType<typeof page.frameLocator>;
};

function barRoot(document: Document): ShadowRoot | null {
  return document.querySelector("laravel-debugbar")?.shadowRoot ?? null;
}

export async function open(
  query: Record<string, string>,
  waitForBar = true,
  saved: Record<string, unknown> = {},
  pointer: "live" | "ignored" = "live",
): Promise<Opened> {
  localStorage.clear();
  if (Object.keys(saved).length) localStorage.setItem("laravel-debugbar", JSON.stringify(saved));
  sessionStorage.clear();
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;top:0;left:0;width:1800px;height:900px;border:0";
  if (pointer === "ignored") frame.style.pointerEvents = "none";
  frame.src = `/index.html?${new URLSearchParams(query)}`;
  document.body.append(frame);
  await new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
  const win = frame.contentWindow as Opened["window"];
  if (waitForBar)
    await expect
      .poll(() => barRoot(win.document)?.querySelector("#laravel-debugbar") ?? null, {
        timeout: 8000,
      })
      .not.toBeNull();
  return {
    window: win,
    document: win.document,
    get root() {
      return barRoot(win.document) ?? win.document;
    },
    bar: page.frameLocator(page.elementLocator(frame)),
  };
}

export const openToMeasure = (
  query: Record<string, string>,
  waitForBar = true,
  saved: Record<string, unknown> = {},
): Promise<Opened> => open(query, waitForBar, saved, "ignored");

export function closeAll() {
  document.querySelectorAll("iframe").forEach((frame) => frame.remove());
}
