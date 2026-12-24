import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, open } from "~tests/browser/open.ts";

afterEach(closeAll);

describe("a failing API", () => {
  test("tells that the request is not stored", async () => {
    const opened = await open({ record: "rust/orders", api: "failing" });

    await opened.bar.getByRole("button", { name: "request", exact: true }).click();

    await expect.element(opened.bar.getByText("This request is no longer stored.")).toBeVisible();
  });

  test("raises no error in the page", async () => {
    const opened = await open({ record: "rust/orders", api: "failing" });

    await opened.bar.getByRole("button", { name: "request", exact: true }).click();

    await expect.element(opened.bar.getByText("This request is no longer stored.")).toBeVisible();
    expect(opened.window.__errors).toEqual([]);
  });

  test("a slow API still ends with the record shown", async () => {
    const opened = await open({ record: "rust/orders", api: "slow" });

    await opened.bar.getByRole("button", { name: "request", exact: true }).click();

    await expect.element(opened.bar.getByText("Duration", { exact: true })).toBeVisible();
  });
});
