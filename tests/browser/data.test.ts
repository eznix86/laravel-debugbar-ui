import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, open } from "~tests/browser/open.ts";

afterEach(closeAll);

describe("memory in the request line", () => {
  test.each([
    ["ai", "Request memory", "·3.0 MB"],
    ["rust/orders", "Peak memory", "·154 MB"],
    ["go/orders", "Peak memory", "·37 MB"],
  ])("%s shows its %s", async (record, title, text) => {
    const opened = await open({ record });

    const memory = opened.bar.getByTitle(title);

    await expect.element(memory).toHaveTextContent(text);
  });

  test("a record with request memory does not show peak memory too", async () => {
    const opened = await open({ record: "ai" });

    const peak = opened.bar.getByTitle("Peak memory");

    await expect.element(peak).not.toBeInTheDocument();
  });
});

describe("the Request tab", () => {
  test.each([
    ["failed", "Route name", "checkout.pay"],
    ["failed", "Middleware", "app::auth"],
    ["go/orders", "Middleware", "go.laravel.com/middleware.EncryptCookies"],
    ["rust/orders", "Middleware", "laravel::cookie::EncryptCookies"],
  ])("%s shows %s once: %s", async (record, _row, text) => {
    const opened = await open({ record });
    await opened.bar.getByRole("button", { name: "request", exact: true }).click();

    const value = opened.bar.getByText(text, { exact: true });

    await expect.element(value).toBeVisible();
  });
});

describe("the Exceptions tab", () => {
  test("shows the stack trace when the record has one", async () => {
    const opened = await open({ record: "failed" });

    await opened.bar.getByRole("button", { name: /^Exceptions/ }).click();

    await expect.element(opened.bar.getByText("Stack trace (3)")).toBeVisible();
  });

  test("shows no stack trace when the record has none", async () => {
    const opened = await open({ record: "go/error" });

    await opened.bar.getByRole("button", { name: /^Exceptions/ }).click();

    await expect.element(opened.bar.getByText("Stack trace")).not.toBeInTheDocument();
  });
});
