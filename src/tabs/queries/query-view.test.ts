import { describe, expect, test } from "vite-plus/test";

import { aQuery, aRecord } from "~/testing/bar.tsx";
import {
  connectionsOf,
  emptyText,
  longestOf,
  summaryText,
  filterRows,
  orderRows,
  type Filters,
} from "~/tabs/queries/query-view.ts";

const none: Omit<Filters, "order"> = { onlyDuplicates: false, connection: "" };

const queries = [
  aQuery({ sql: "a", duration_ms: 1, connection: "main" }),
  aQuery({ sql: "b", duration_ms: 5, connection: "replica", duplicate: true }),
  aQuery({ sql: "c", duration_ms: 3, connection: "main", duplicate: true }),
];

const sqls = (rows: { query: { sql: string } }[]) => rows.map((row) => row.query.sql);

describe("the rows of the Queries tab", () => {
  test("come in the order of the record, with their position", () => {
    const rows = filterRows(queries, none);

    expect(rows.map((row) => [row.query.sql, row.index])).toEqual([
      ["a", 0],
      ["b", 1],
      ["c", 2],
    ]);
  });

  test("the slowest order puts the longest query first and keeps each position", () => {
    const rows = orderRows(filterRows(queries, none), "duration");

    expect(rows.map((row) => [row.query.sql, row.index])).toEqual([
      ["b", 1],
      ["c", 2],
      ["a", 0],
    ]);
  });

  test("the order in time leaves the rows as they are", () => {
    const rows = orderRows(filterRows(queries, none), "time");

    expect(sqls(rows)).toEqual(["a", "b", "c"]);
  });

  test("duplicates only keeps the duplicates", () => {
    const rows = filterRows(queries, { ...none, onlyDuplicates: true });

    expect(sqls(rows)).toEqual(["b", "c"]);
  });

  test("a connection keeps its own queries", () => {
    const rows = filterRows(queries, { ...none, connection: "main" });

    expect(sqls(rows)).toEqual(["a", "c"]);
  });

  test("a connection the record does not have is ignored", () => {
    const rows = filterRows(queries, { ...none, connection: "gone" });

    expect(sqls(rows)).toEqual(["a", "b", "c"]);
  });

  test("both filters apply together", () => {
    const rows = filterRows(queries, { ...none, onlyDuplicates: true, connection: "main" });

    expect(sqls(rows)).toEqual(["c"]);
  });
});

describe("facts about the queries", () => {
  test("the connections are listed once, in order of first use", () => {
    expect(connectionsOf(queries)).toEqual(["main", "replica"]);
  });

  test("the longest query is never zero", () => {
    expect([longestOf(queries), longestOf([]), longestOf([aQuery({ duration_ms: 0 })])]).toEqual([
      5, 0.001, 0.001,
    ]);
  });
});

describe("the summary line", () => {
  test("counts the queries and their time", () => {
    const text = summaryText(
      aRecord([], { queries: [aQuery({ duration_ms: 1.5 }), aQuery({ duration_ms: 2 })] }),
    );

    expect(text).toBe("2 queries in 3.50ms");
  });

  test("says query for one query", () => {
    const text = summaryText(aRecord([], { queries: [aQuery({ duration_ms: 12 })] }));

    expect(text).toBe("1 query in 12ms");
  });

  test("adds the duplicates and the excluded queries", () => {
    const record = aRecord([], { queries: queries, queries_excluded: 4 });

    expect(summaryText(record)).toBe("3 queries in 9.00ms · 2 duplicates · 4 excluded");
  });
});

describe("the empty text", () => {
  test("says there are no queries", () => {
    expect(emptyText(aRecord())).toBe("No queries.");
  });

  test("says how many queries were excluded", () => {
    expect(emptyText(aRecord([], { queries_excluded: 3 }))).toBe("No queries. 3 excluded.");
  });
});
