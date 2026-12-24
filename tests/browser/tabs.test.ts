import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, open } from "~tests/browser/open.ts";

afterEach(closeAll);

describe.each([
  ["rust/orders", /^queries/, "src/http/handlers/orders.rs:57"],
  ["rust/demo", /^messages/, "Debugbar demo ran"],
  ["rust/demo", /^Cache/, "Cache key written"],
  ["rust/orders", /^session/i, "_token"],
  ["ai", /^AI/, "HelpAgent"],
  ["failed", /^Exceptions/, "the payment gateway timed out"],
  ["go/error", /^Exceptions/, "the payment gateway timed out"],
  ["empty", /^request$/, "Duration"],
])("the tab of %s", (record, name, text) => {
  test(`${name} shows ${text}`, async () => {
    const opened = await open({ record });

    await opened.bar.getByRole("button", { name }).click();

    await expect.element(opened.bar.getByText(text, { exact: false }).first()).toBeVisible();
  });
});

describe("a record with almost no features", () => {
  test("says there are no queries", async () => {
    const opened = await open({ record: "empty" });

    await opened.bar.getByRole("button", { name: /^queries/ }).click();

    await expect.element(opened.bar.getByText("No queries.")).toBeVisible();
  });

  test("keeps the Request tab", async () => {
    const opened = await open({ record: "empty" });

    const request = opened.bar.getByRole("button", { name: "request", exact: true });

    await expect.element(request).toBeVisible();
  });
});
