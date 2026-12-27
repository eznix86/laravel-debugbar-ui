import { expect } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import { bootFor, createFakeApi } from "~/dev/fake-api.ts";
import { hostCss, hostPage } from "~/dev/hosts.ts";
import type { Opened } from "~tests/browser/open.ts";

export type BuiltOptions = {
  host?: "plain" | "aggressive";
  pointer?: "live" | "ignored";
  head?: string;
  body?: string;
  doctype?: "standards" | "none";
};

export type OpenedBuilt = Opened & { window: Opened["window"] & { __violations: string[] } };

export async function openBuilt(options: BuiltOptions = {}): Promise<OpenedBuilt> {
  const { host = "plain", pointer = "live", head = "", body = "", doctype = "standards" } = options;
  localStorage.clear();
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;top:0;left:0;width:1800px;height:900px;border:0";
  if (pointer === "ignored") frame.style.pointerEvents = "none";
  frame.src = "/index.html?bar=off&record=rust/orders";
  document.body.append(frame);
  await new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
  const win = frame.contentWindow as OpenedBuilt["window"];
  win.fetch = createFakeApi("rust/orders", "ok", win.fetch.bind(win), location.origin);
  win.document.open();
  const prologue = doctype === "standards" ? "<!doctype html>" : "";
  win.document.write(`${prologue}<html><head>
    ${head}
    <script>
      window.__errors = [];
      window.__violations = [];
      addEventListener("error", (e) => window.__errors.push(e.message));
      addEventListener("securitypolicyviolation", (e) => window.__violations.push(e.violatedDirective + " " + e.blockedURI));
    </script>
    ${hostCss[host] && `<style>${hostCss[host]}</style>`}
    <script>window.__debugbar = ${JSON.stringify(bootFor("rust/orders"))};</script>
    <script src="/dist/debugbar.js" defer></script>
    </head><body>${hostPage}${body}</body></html>`);
  win.document.close();
  const shadowOf = () => win.document.querySelector("laravel-debugbar")?.shadowRoot ?? null;
  await expect.poll(() => shadowOf()?.querySelector("#laravel-debugbar") ?? null).not.toBeNull();
  await expect.poll(() => shadowOf()?.querySelector(".dbb-tab") ?? null).not.toBeNull();
  return {
    window: win,
    document: win.document,
    get root() {
      return shadowOf() as ShadowRoot;
    },
    bar: page.frameLocator(page.elementLocator(frame)),
  };
}
