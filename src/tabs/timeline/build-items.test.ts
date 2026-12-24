import { describe, expect, test } from "vite-plus/test";

import { requestItem, timelineCount, timelineItems } from "~/tabs/timeline/build-items.ts";
import { anEntry, aQuery, aRecord } from "~/testing/bar.tsx";
import type { DebugRecord } from "~/types/record.ts";

const record = (extra: Partial<DebugRecord> = {}): DebugRecord =>
  aRecord([], { duration_ms: 100, ...extra });

const labels = (extraRecord: DebugRecord, withQueries = false) =>
  timelineItems(extraRecord, withQueries).map((item) => item.label);

describe("the items of a timeline", () => {
  test("a measure is an item of kind measure", () => {
    const [item] = timelineItems(
      record({
        measures: [{ label: "Render", start_ms: 5, duration_ms: 20, params: [["rows", "3"]] }],
      }),
      false,
    );

    expect(item).toMatchObject({
      label: "Render",
      start_ms: 5,
      duration_ms: 20,
      kind: "measure",
      params: [["rows", "3"]],
    });
  });

  test("a phase is named Middleware or Handler", () => {
    const items = timelineItems(
      record({
        phases: [
          { kind: "middleware", detail: "auth", start_ms: 0, duration_ms: 5 },
          { kind: "handler", detail: "orders", start_ms: 5, duration_ms: 40, includes: ["auth"] },
        ],
      }),
      false,
    );

    expect(items.map((item) => [item.label, item.detail, item.kind, item.includes])).toEqual([
      ["Middleware", "auth", "middleware", []],
      ["Handler", "orders", "handler", ["auth"]],
    ]);
  });

  test("items start in time order, and the longer one comes first at the same start", () => {
    const items = timelineItems(
      record({
        measures: [
          { label: "late", start_ms: 30, duration_ms: 1 },
          { label: "short", start_ms: 10, duration_ms: 1 },
          { label: "long", start_ms: 10, duration_ms: 9 },
        ],
      }),
      false,
    );

    expect(items.map((item) => item.label)).toEqual(["long", "short", "late"]);
  });

  test("queries are items only when the package says so", () => {
    const queries = [aQuery({ sql: "select  1\n from t", start_ms: 3, duration_ms: 2 })];

    expect(labels(record({ queries }), false)).toEqual([]);
    expect(timelineItems(record({ queries }), true)[0]).toMatchObject({
      label: "Query",
      detail: "select 1 from t",
      kind: "query",
      sql: "select  1\n from t",
    });
  });

  test("a cache entry is named Cache with its message and store", () => {
    const [item] = timelineItems(
      record({
        activity: [
          anEntry("cache", "cache hit", {
            fields: [["store", "redis"]],
            at_ms: 20,
            duration_ms: 4,
          }),
        ],
      }),
      false,
    );

    expect(item).toMatchObject({
      label: "Cache",
      detail: "hit · redis",
      kind: "cache",
      start_ms: 16,
      duration_ms: 4,
      dot: false,
    });
  });

  test("an HTTP call loses the duration in its message", () => {
    const [item] = timelineItems(
      record({
        activity: [
          anEntry("http", "http GET https://x.test/a 12ms", { duration_ms: 12, at_ms: 30 }),
        ],
      }),
      false,
    );

    expect(item).toMatchObject({ label: "HTTP", detail: "GET https://x.test/a", kind: "http" });
  });

  test("a view is named by its view field", () => {
    const [item] = timelineItems(
      record({
        activity: [
          anEntry("views", "View rendered", { fields: [["view", "orders.index"]], duration_ms: 2 }),
        ],
      }),
      false,
    );

    expect(item).toMatchObject({ label: "View", detail: "orders.index", kind: "view" });
  });

  test("an entry without a duration is a dot that starts at its time", () => {
    const [item] = timelineItems(
      record({ activity: [anEntry("broadcast", "sent", { at_ms: 7 })] }),
      false,
    );

    expect(item).toMatchObject({
      label: "Broadcast",
      dot: true,
      start_ms: 7,
      duration_ms: 0,
      driver: "log",
    });
  });

  test("only a mail that was sent is timed", () => {
    const items = timelineItems(
      record({
        activity: [
          anEntry("mail", "Mail queued", { duration_ms: 1 }),
          anEntry("mail", "Mail sent", { duration_ms: 1, fields: [["mailer", "smtp"]] }),
        ],
      }),
      false,
    );

    expect(items.map((item) => [item.label, item.driver])).toEqual([["Mail", "smtp"]]);
  });

  test("a Slack notification names slack as its driver", () => {
    const [item] = timelineItems(
      record({ activity: [anEntry("notification", "Slack message", { duration_ms: 1 })] }),
      false,
    );

    expect(item.driver).toBe("slack");
  });

  test("a long payload is cut to 200 characters", () => {
    const [item] = timelineItems(
      record({
        activity: [
          anEntry("http", "http GET /a", {
            duration_ms: 1,
            fields: [["payload", "x".repeat(300)]],
          }),
        ],
      }),
      false,
    );

    expect(item.params[0][1]).toBe(`${"x".repeat(200)}…`);
  });

  test("a kind the timeline does not know is left out", () => {
    expect(labels(record({ activity: [anEntry("exceptions", "boom")] }))).toEqual([]);
  });
});

describe("the parent of an item", () => {
  const nested = record({
    measures: [
      { label: "outer", start_ms: 0, duration_ms: 50 },
      { label: "inner", start_ms: 10, duration_ms: 10 },
      { label: "innermost", start_ms: 12, duration_ms: 2 },
      { label: "after", start_ms: 60, duration_ms: 5 },
    ],
  });

  test("is the shortest item that contains it", () => {
    const parents = timelineItems(nested, false).map((item) => [item.label, item.parent?.label]);

    expect(parents).toEqual([
      ["outer", undefined],
      ["inner", "outer"],
      ["innermost", "inner"],
      ["after", undefined],
    ]);
  });

  test("a dot is never a parent", () => {
    const items = timelineItems(
      record({
        activity: [
          anEntry("broadcast", "first", { at_ms: 7 }),
          anEntry("broadcast", "second", { at_ms: 7 }),
        ],
      }),
      false,
    );

    expect(items.map((item) => item.parent?.label)).toEqual([undefined, undefined]);
  });
});

describe("the request item", () => {
  test("an HTTP request shows its route and its method and status", () => {
    const item = requestItem(record({ route: "/orders/{id}", method: "POST", status: 201 }));

    expect(item).toMatchObject({
      label: "Request",
      detail: "/orders/{id}",
      duration_ms: 100,
      chips: { method: "POST", status: 201 },
    });
  });

  test("falls back to the path of the address", () => {
    const item = requestItem(record({ route: undefined, uri: "/orders?page=2" }));

    expect(item.detail).toBe("/orders");
  });

  test.each([
    ["command", "Command"],
    ["job", "Job"],
  ])("a %s is named %s and has no chips", (kind, label) => {
    const item = requestItem(record({ kind, uri: "orders:sync" }));

    expect(item).toMatchObject({ label, detail: "orders:sync", chips: null });
  });
});

describe("the count of the Timeline tab", () => {
  const counted = record({
    measures: [{ label: "a", start_ms: 0, duration_ms: 1 }],
    queries: [aQuery(), aQuery()],
  });

  test("counts the items without queries when the package keeps them in the Queries tab", () => {
    expect(timelineCount(counted, false)).toBe(1);
  });

  test("counts the queries when they are timeline items", () => {
    expect(timelineCount(counted, true)).toBe(3);
  });

  test("keeps both counts for the same record", () => {
    expect([timelineCount(counted, true), timelineCount(counted, false)]).toEqual([3, 1]);
  });
});
