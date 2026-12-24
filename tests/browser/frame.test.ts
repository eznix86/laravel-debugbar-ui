import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, open, type Opened } from "~tests/browser/open.ts";

afterEach(closeAll);

const requestLine = /^Request GET \/orders, 200/;
const activeKey = (opened: Opened) =>
  (opened.root as ShadowRoot).activeElement?.getAttribute("aria-label");

async function openMenu(opened: Opened) {
  await opened.bar.getByRole("button", { name: requestLine }).click();
  await expect.element(opened.bar.getByRole("combobox", { name: "Search history" })).toBeVisible();
}

describe("the request menu", () => {
  test("keeps focus in the search while the list redraws", async () => {
    const opened = await open({ record: "rust/orders" });
    await openMenu(opened);

    await opened.bar.getByRole("combobox", { name: "Search history" }).fill("zzz");

    await expect.element(opened.bar.getByText("No requests match.")).toBeVisible();
    expect(activeKey(opened)).toBe("Search history");
  });

  test("keeps what was typed after the list redraws", async () => {
    const opened = await open({ record: "rust/orders" });
    await openMenu(opened);

    await opened.bar.getByRole("combobox", { name: "Search history" }).fill("zzz");

    await expect.element(opened.bar.getByText("No requests match.")).toBeVisible();
    await expect
      .element(opened.bar.getByRole("combobox", { name: "Search history" }))
      .toHaveValue("zzz");
  });

  test("closes on a click outside the bar", async () => {
    const opened = await open({ record: "rust/orders" });
    await openMenu(opened);

    await opened.bar.getByRole("heading", { name: "Orders" }).click();

    await expect.element(opened.bar.getByRole("listbox")).not.toBeInTheDocument();
  });

  test("stays open on a click inside the menu", async () => {
    const opened = await open({ record: "rust/orders" });
    await openMenu(opened);

    await opened.bar.getByRole("combobox", { name: "Search history" }).click();

    await expect.element(opened.bar.getByRole("listbox")).toBeVisible();
  });

  test("gives focus back to the request button when Escape closes it", async () => {
    const opened = await open({ record: "rust/orders" });
    await openMenu(opened);

    const search = (opened.root as ShadowRoot).activeElement as HTMLElement;
    search.dispatchEvent(
      new (opened.window as unknown as typeof globalThis).KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
      }),
    );

    await expect.poll(() => activeKey(opened)).toMatch(requestLine);
  });
});

describe("the element picker", () => {
  async function startPicking(opened: Opened) {
    await opened.bar.getByRole("button", { name: "Annotate" }).click();
    await expect
      .poll(() => opened.document.documentElement.classList.contains("dbb-picking"))
      .toBe(true);
  }

  test("ignores a click on the bar", async () => {
    const opened = await open({ record: "rust/orders" });
    await startPicking(opened);

    await opened.bar.getByRole("button", { name: "Settings" }).click();

    expect(opened.document.documentElement.classList.contains("dbb-picking")).toBe(true);
  });

  test("selects a page element and opens the note", async () => {
    const opened = await open({ record: "rust/orders" });
    await startPicking(opened);

    await opened.bar.getByRole("link", { name: "Order list" }).click({ force: true });

    await expect.element(opened.bar.getByRole("dialog", { name: "Annotation" })).toBeVisible();
  });

  test("stops picking once an element is selected", async () => {
    const opened = await open({ record: "rust/orders" });
    await startPicking(opened);

    await opened.bar.getByRole("link", { name: "Order list" }).click({ force: true });

    await expect
      .poll(() => opened.document.documentElement.classList.contains("dbb-picking"))
      .toBe(false);
  });
});

describe("the stylesheet", () => {
  test("the bar still appears when the stylesheet fails to load", async () => {
    const opened = await open({ record: "rust/orders", css: "missing" });

    await expect.element(opened.bar.getByRole("button", { name: requestLine })).toBeVisible();
  });

  test("the shadow root holds its own link to the same stylesheet", async () => {
    const opened = await open({ record: "rust/orders" });

    const own = (opened.root as ShadowRoot).querySelector("link")?.href;

    expect(own).toBe(opened.document.querySelector<HTMLLinkElement>("head link")?.href);
  });
});

describe("switching between tabs", () => {
  test("the timeline keeps its zoom", async () => {
    const opened = await open({ record: "rust/orders" });
    await opened.bar.getByRole("button", { name: /^timeline/ }).click();
    await opened.bar.getByRole("button", { name: "4x" }).click();

    await opened.bar.getByRole("button", { name: /^Views/ }).click();
    await opened.bar.getByRole("button", { name: /^timeline/ }).click();

    await expect
      .element(opened.bar.getByRole("button", { name: "4x" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  test("the timeline keeps its scroll", async () => {
    const opened = await open({ record: "rust/orders" });
    await opened.bar.getByRole("button", { name: /^timeline/ }).click();
    await opened.bar.getByRole("button", { name: "8x" }).click();
    const scroller = () =>
      (opened.root as ShadowRoot).querySelector(".dbb-tl-scroll") as HTMLElement;
    scroller().scrollLeft = 300;
    await expect.poll(() => scroller().scrollLeft).toBe(300);

    await opened.bar.getByRole("button", { name: /^Views/ }).click();
    await opened.bar.getByRole("button", { name: /^timeline/ }).click();

    await expect.poll(() => scroller().scrollLeft).toBe(300);
  });
});

describe("a click on the Views tab", () => {
  test("draws the table once and never redraws it", async () => {
    const opened = await open({ record: "rust/orders" }, true, { view: "open", tab: "request" });
    await expect.element(opened.bar.getByRole("rowheader", { name: "Kind" })).toBeVisible();
    const shadow = opened.root as ShadowRoot;
    const inserted: string[] = [];
    const touched: string[] = [];
    const watcher = new (
      opened.window as unknown as { MutationObserver: typeof MutationObserver }
    ).MutationObserver((records) => {
      for (const record of records) {
        if (
          record.target instanceof (opened.window as unknown as typeof globalThis).Node &&
          (record.target as Element).closest?.("table")
        ) {
          touched.push(record.type);
        }
        for (const node of record.addedNodes) {
          if (
            node instanceof (opened.window as unknown as typeof globalThis).Element &&
            (node.matches("table") || node.querySelector("table"))
          ) {
            inserted.push(node.localName);
          }
        }
      }
    });
    watcher.observe(shadow, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });

    await opened.bar.getByRole("button", { name: /^Views/ }).click();
    await expect.element(opened.bar.getByText("orders.index")).toBeVisible();
    await new Promise((resolve) => setTimeout(resolve, 400));
    watcher.disconnect();

    expect([inserted.length, touched.length]).toEqual([1, 0]);
  });
});

describe("the many queries record", () => {
  test("shows 500 on the Queries tab and raises no error", async () => {
    const opened = await open({ record: "many-queries" });

    await expect.element(opened.bar.getByRole("button", { name: /^queries\s*500$/ })).toBeVisible();
    expect(opened.window.__errors).toEqual([]);
  });

  test("draws the repeated queries as 5 groups beside 18 single queries", async () => {
    const opened = await open({ record: "many-queries" });
    await opened.bar.getByRole("button", { name: /^queries\s*500$/ }).click();

    await expect
      .poll(() => (opened.root as ShadowRoot).querySelectorAll(".dbb-queries tr").length, {
        timeout: 8000,
      })
      .toBe(23);
  });

  test("shows its 170 queries when the first group is opened", async () => {
    const opened = await open({ record: "many-queries" });
    await opened.bar.getByRole("button", { name: /^queries\s*500$/ }).click();

    await opened.bar.getByRole("button", { name: "×170" }).first().click();

    await expect
      .poll(() => (opened.root as ShadowRoot).querySelectorAll(".dbb-queries tr").length, {
        timeout: 8000,
      })
      .toBe(23 + 170);
  });
});

describe.each(["bottom", "left", "right"])("the %s dock", (dock) => {
  test("shows the Views tab and its table", async () => {
    const opened = await open({ record: "rust/orders" }, true, { view: "open", dock });

    await opened.bar.getByRole("button", { name: /^Views/ }).click();

    await expect.element(opened.bar.getByText("orders.index")).toBeVisible();
  });

  test("a collapsed bar still lists the tabs", async () => {
    const opened = await open({ record: "rust/orders" }, true, { view: "collapsed", dock });

    await expect.element(opened.bar.getByRole("button", { name: /^Views/ })).toBeVisible();
  });
});
