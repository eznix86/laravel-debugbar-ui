import { describe, expect, test } from "vite-plus/test";

import { manyQueries, mixedQueries } from "~/dev/generate.ts";
import { entries } from "~/dev/records.ts";
import { queryItems } from "~/tabs/queries/group-queries.ts";
import { timelineItems } from "~/tabs/timeline/build-items.ts";
import type { DebugRecord } from "~/types/record.ts";

const base = entries["go/orders"].record;
const record = manyQueries(base) as unknown as DebugRecord;
const items = queryItems(record.queries, { onlyDuplicates: false, connection: "", order: "time" });
const groups = items.filter((item) => item.kind === "group");

describe("the many queries record", () => {
  test("has 500 queries", () => {
    expect(record.queries).toHaveLength(500);
  });

  test("is the same record every time", () => {
    expect(manyQueries(base)).toEqual(manyQueries(base));
  });

  test("takes about 200 ms in total", () => {
    const total = record.queries.reduce((sum, query) => sum + query.duration_ms, 0);

    expect(Math.round(total)).toBe(202);
  });

  test("has three shapes that repeat many times with other values", () => {
    const shapes = groups.filter((group) => !group.sameValues).map((group) => group.rows.length);

    expect(shapes).toEqual([170, 170, 136]);
  });

  test("keeps the values of a shape out of its SQL text", () => {
    const texts = new Set(record.queries.map((query) => query.sql));

    expect(texts.size).toBe(23);
  });

  test("has a few real duplicates, flagged as the server flags them", () => {
    const duplicates = record.queries.filter((query) => query.duplicate);
    const same = groups.filter((group) => group.sameValues).map((group) => group.rows.length);

    expect(duplicates).toHaveLength(6);
    expect(same).toEqual([4, 2]);
  });

  test("runs every query inside the handler", () => {
    const parents = timelineItems(record, true)
      .filter((item) => item.kind === "query")
      .map((item) => item.parent?.kind);

    expect(new Set(parents)).toEqual(new Set(["handler"]));
  });

  test("has single queries that occur once", () => {
    const singles = items.filter((item) => item.kind === "single");

    expect(singles).toHaveLength(18);
  });

  test("starts each query after the one before it", () => {
    const starts = record.queries.map((query) => query.start_ms);

    expect(starts).toEqual(starts.toSorted((a, b) => a - b));
  });
});

describe("the mixed queries record", () => {
  test("has two connections, a slow query and a duplicate", () => {
    const { queries } = mixedQueries(base) as unknown as DebugRecord;

    expect(new Set(queries.map((query) => query.connection))).toEqual(
      new Set(["default", "replica"]),
    );
    expect(queries.some((query) => query.slow)).toBe(true);
    expect(queries.filter((query) => query.duplicate)).toHaveLength(2);
  });
});
