import { expect, test } from "vite-plus/test";

import { lineLevel } from "~/tabs/logs/line-level.ts";

test.each([
  ["[2026-01-01] local.ERROR: failed", "is-error"],
  ["[2026-01-01] local.CRITICAL: down", "is-error"],
  ["[2026-01-01] local.WARNING: slow", "is-warning"],
  ["[2026-01-01] local.WARN: slow", "is-warning"],
  ["[2026-01-01] local.INFO: started", ""],
  ["an ERRORS word is not a level", ""],
])("%s is %j", (line, level) => {
  expect(lineLevel(line)).toBe(level);
});
