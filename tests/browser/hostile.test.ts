import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, open } from "~tests/browser/open.ts";

afterEach(closeAll);

describe("text from a record is never run as HTML", () => {
  test.each([
    /^request$/,
    /^queries/,
    /^messages/,
    /^timeline/,
    /^Exceptions/,
    /^session/i,
    /^AI/,
    /^Cache/,
    /^Config/,
  ])("on the %s tab", async (name) => {
    const opened = await open({ record: "hostile" });

    await opened.bar.getByRole("button", { name }).click();

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(opened.window.__pwned).toBeUndefined();
    expect(opened.root.querySelectorAll("#laravel-debugbar img")).toHaveLength(0);
  });
});
