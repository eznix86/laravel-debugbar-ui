import { describe, expect, test } from "vite-plus/test";

import type { TimelineItem } from "~/tabs/timeline/timeline-item.ts";
import { tipRows } from "~/tabs/timeline/tip-rows.ts";

const item = (extra: Partial<TimelineItem> = {}): TimelineItem => ({
  label: "Measure",
  start_ms: 2,
  duration_ms: 12,
  kind: "measure",
  params: [],
  ...extra,
});

describe("the rows of a tooltip", () => {
  test("a timed item shows its start and duration", () => {
    expect(tipRows(item(), null)).toEqual([
      ["Start", "2.00ms"],
      ["Duration", "12ms"],
    ]);
  });

  test("a dot has no duration", () => {
    expect(tipRows(item({ dot: true }), null)).toEqual([["Start", "2.00ms"]]);
  });

  test("shows the self time when there is one", () => {
    expect(tipRows(item(), 4.5)).toContainEqual(["Self time", "4.50ms"]);
  });

  test("lists the middleware a phase includes", () => {
    const rows = tipRows(item({ includes: ["auth", "throttle"] }), null);

    expect(rows).toContainEqual(["Includes middleware", "auth, throttle"]);
  });

  test("shows the parameters and then the location", () => {
    const rows = tipRows(item({ params: [["table", "orders"]], location: "src/a.rs:4" }), null);

    expect(rows.slice(-2)).toEqual([
      ["table", "orders"],
      ["Location", "src/a.rs:4"],
    ]);
  });
});
