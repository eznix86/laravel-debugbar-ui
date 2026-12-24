import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, open, openToMeasure } from "~tests/browser/open.ts";

afterEach(closeAll);

const queriesTab = { view: "open", tab: "queries" };

describe.each(["plain", "dark", "aggressive"])("the Queries tab on the %s page", (page) => {
  test("explains a query and shows the plan", async () => {
    const opened = await open({ record: "rust/orders", page }, true, queriesTab);

    await opened.bar.getByRole("button", { name: "Explain" }).first().click();

    await expect.element(opened.bar.getByText("Seq Scan on orders")).toBeVisible();
    await expect
      .element(opened.bar.getByRole("button", { name: "Visual explain ↗" }))
      .toBeVisible();
  });

  test("runs a query and shows the rows", async () => {
    const opened = await open({ record: "rust/orders", page }, true, queriesTab);

    await opened.bar.getByRole("button", { name: "Run" }).first().click();

    await expect.element(opened.bar.getByText("1 row")).toBeVisible();
  });

  test("opens a group of repeated queries and lists its values", async () => {
    const opened = await open({ record: "many-queries", page }, true, queriesTab);
    const group = opened.bar.getByRole("button", { name: "×170" }).first();

    await group.click();

    await expect.element(group).toHaveAttribute("aria-expanded", "true");
    await expect.element(opened.bar.getByText("bindings: 1000").first()).toBeVisible();
  });

  test("raises no error", async () => {
    const opened = await open({ record: "rust/orders", page }, true, queriesTab);

    await opened.bar.getByRole("button", { name: "Explain" }).first().click();

    await expect.element(opened.bar.getByText("Seq Scan on orders")).toBeVisible();
    expect(opened.window.__errors).toEqual([]);
  });
});

describe("the colors of a query", () => {
  test("a keyword has a color other than the plain text", async () => {
    const opened = await openToMeasure({ record: "rust/orders" }, true, queriesTab);
    await expect.poll(() => opened.root.querySelector(".dbb-sql .dbb-syn-keyword")).not.toBeNull();

    const sql = opened.root.querySelector(".dbb-sql") as Element;
    const keyword = sql.querySelector(".dbb-syn-keyword") as Element;

    expect(opened.window.getComputedStyle(keyword).color).not.toBe(
      opened.window.getComputedStyle(sql).color,
    );
  });
});

describe("the many queries record", () => {
  test("opens the Queries tab and keeps the page free of errors", async () => {
    const opened = await open({ record: "many-queries" }, true, queriesTab);

    await expect.element(opened.bar.getByRole("button", { name: "Format SQL" })).toBeVisible();
    expect(opened.window.__errors).toEqual([]);
  });
});
