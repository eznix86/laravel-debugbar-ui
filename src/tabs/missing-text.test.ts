import { expect, test } from "vite-plus/test";

import { missingText } from "~/tabs/missing-text.ts";

test.each([
  [{ missing: 403 }, "History is not available from this address."],
  [{ missing: 0 }, "This request could not be loaded."],
  [{ missing: 404 }, "This request is no longer stored."],
  [null, "Loading…"],
  [undefined, "Loading…"],
])("%j reads %s", (stored, text) => {
  expect(missingText(stored)).toBe(text);
});
