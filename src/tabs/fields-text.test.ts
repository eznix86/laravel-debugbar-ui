import { expect, test } from "vite-plus/test";

import { fieldsText } from "~/tabs/fields-text.ts";

test("fields read as key=value joined with a dot", () => {
  const text = fieldsText([
    ["store", "redis"],
    ["key", "user:1"],
  ]);

  expect(text).toBe("store=redis · key=user:1");
});

test("no fields read as an empty text", () => {
  expect(fieldsText([])).toBe("");
});
