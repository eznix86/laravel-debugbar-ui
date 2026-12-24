import { expect, test } from "vite-plus/test";

import { covered } from "~/tabs/covered.ts";

test.each([
  ["no spans", [], 0],
  ["one span", [{ start_ms: 1, duration_ms: 4 }], 4],
  [
    "two spans apart",
    [
      { start_ms: 0, duration_ms: 2 },
      { start_ms: 5, duration_ms: 3 },
    ],
    5,
  ],
  [
    "two spans that overlap",
    [
      { start_ms: 0, duration_ms: 6 },
      { start_ms: 4, duration_ms: 6 },
    ],
    10,
  ],
  [
    "a span inside another",
    [
      { start_ms: 0, duration_ms: 10 },
      { start_ms: 2, duration_ms: 3 },
    ],
    10,
  ],
  [
    "spans given out of order",
    [
      { start_ms: 5, duration_ms: 3 },
      { start_ms: 0, duration_ms: 2 },
    ],
    5,
  ],
  [
    "a span with no duration",
    [
      { start_ms: 0, duration_ms: null },
      { start_ms: 1, duration_ms: 2 },
    ],
    2,
  ],
])("%s cover %d ms", (_name, spans, expected) => {
  expect(covered(spans)).toBe(expected);
});
