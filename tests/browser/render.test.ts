import { afterEach, describe, expect, test } from "vite-plus/test";

import { entries, recordNames } from "~/dev/records.ts";
import { closeAll, open } from "~tests/browser/open.ts";

afterEach(closeAll);

describe("every record", () => {
  test.each(recordNames)("%s renders its request line with no console error", async (name) => {
    const { method, uri, status } = entries[name].record;

    const opened = await open({ record: name });

    await expect
      .element(
        opened.bar.getByRole("button", {
          name: `Request ${method} ${uri}, ${status}`,
        }),
      )
      .toBeVisible();
    expect(opened.window.__errors).toEqual([]);
  });
});
