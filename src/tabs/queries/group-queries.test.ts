import { describe, expect, test } from "vite-plus/test";

import {
  groupKey,
  longestTime,
  membersOf,
  queryItems,
  timeOf,
  type Group,
  type Item,
} from "~/tabs/queries/group-queries.ts";
import type { Filters } from "~/tabs/queries/query-view.ts";
import { aQuery } from "~/testing/bar.tsx";

const none: Filters = { onlyDuplicates: false, connection: "", order: "time" };

const shape = 'select * from "lines" where "order_id" = $1';

const loop = [
  aQuery({ sql: "select one", duration_ms: 2 }),
  aQuery({ sql: shape, bindings: ["1"], duration_ms: 1 }),
  aQuery({ sql: "select two", duration_ms: 9 }),
  aQuery({ sql: shape, bindings: ["2"], duration_ms: 1.5 }),
  aQuery({ sql: shape, bindings: ["3"], duration_ms: 0.5 }),
];

const labels = (items: Item[]) =>
  items.map((item) =>
    item.kind === "single" ? item.row.query.sql : `${item.sql} x${item.rows.length}`,
  );

const groupOf = (items: Item[]) =>
  items.find((item): item is Group => item.kind === "group") as Group;

describe("grouping repeated queries", () => {
  test("two or more queries with the same SQL text become one group", () => {
    const items = queryItems(loop, none);

    expect(labels(items)).toEqual(["select one", `${shape} x3`, "select two"]);
  });

  test("the group stands where its first query stood", () => {
    const items = queryItems(loop, none);

    expect(items.map((item) => (item.kind === "group" ? item.anchor : item.row.index))).toEqual([
      0, 1, 2,
    ]);
  });

  test("a query that occurs once stays a single row", () => {
    const items = queryItems([aQuery({ sql: "select a" }), aQuery({ sql: "select b" })], none);

    expect(items.map((item) => item.kind)).toEqual(["single", "single"]);
  });

  test("SQL texts that differ in one character are not grouped", () => {
    const items = queryItems(
      [aQuery({ sql: "select 1" }), aQuery({ sql: "select 1 " }), aQuery({ sql: "Select 1" })],
      none,
    );

    expect(items.map((item) => item.kind)).toEqual(["single", "single", "single"]);
  });

  test("the group adds up the time of its queries", () => {
    const group = groupOf(queryItems(loop, none));

    expect(group.total).toBe(3);
  });

  test("other values in the bindings make the note about other values", () => {
    const group = groupOf(queryItems(loop, none));

    expect(group.sameValues).toBe(false);
  });

  test("the same values in every query make the note about the same values", () => {
    const same = [aQuery({ bindings: ["7", "a"] }), aQuery({ bindings: ["7", "a"] })];

    const group = groupOf(queryItems(same, none));

    expect(group.sameValues).toBe(true);
  });

  test("queries without any value have the same values", () => {
    const group = groupOf(queryItems([aQuery({ bindings: [] }), aQuery({ bindings: [] })], none));

    expect(group.sameValues).toBe(true);
  });

  test("counts the queries flagged duplicate", () => {
    const flagged = [aQuery({ duplicate: true }), aQuery({ duplicate: true }), aQuery()];

    const group = groupOf(queryItems(flagged, none));

    expect(group.duplicates).toBe(2);
  });

  test("is slow when one of its queries is slow", () => {
    const group = groupOf(queryItems([aQuery(), aQuery({ slow: true }), aQuery()], none));

    expect(group.slow).toBe(true);
  });

  test("is not slow when none of its queries is slow", () => {
    const group = groupOf(queryItems([aQuery(), aQuery()], none));

    expect(group.slow).toBe(false);
  });

  test("keeps the source when all queries share it", () => {
    const group = groupOf(
      queryItems([aQuery({ origin: "a.php:1" }), aQuery({ origin: "a.php:1" })], none),
    );

    expect(group.origin).toBe("a.php:1");
  });

  test("uses the location when a query has no origin", () => {
    const group = groupOf(
      queryItems([aQuery({ location: "b.php:2" }), aQuery({ location: "b.php:2" })], none),
    );

    expect(group.origin).toBe("b.php:2");
  });

  test("has no source when the queries come from several places", () => {
    const group = groupOf(
      queryItems([aQuery({ origin: "a.php:1" }), aQuery({ origin: "a.php:2" })], none),
    );

    expect(group.origin).toBeNull();
  });
});

describe("filters and grouping", () => {
  const mixed = [
    aQuery({ sql: "s", duplicate: true, connection: "main" }),
    aQuery({ sql: "s", duplicate: false, connection: "main" }),
    aQuery({ sql: "s", duplicate: true, connection: "replica" }),
  ];

  test("the filter applies first, so the group holds only what is left", () => {
    const items = queryItems(mixed, { ...none, onlyDuplicates: true });

    expect(groupOf(items).rows.map((row) => row.index)).toEqual([0, 2]);
  });

  test("one query left after a filter is a single row", () => {
    const items = queryItems(mixed, { ...none, connection: "replica", onlyDuplicates: true });

    expect(items.map((item) => item.kind)).toEqual(["single"]);
  });

  test("a group keeps the first place of the whole record when a filter hides its first query", () => {
    const queries = [
      aQuery({ sql: "s", duplicate: false }),
      aQuery({ sql: "s", duplicate: true }),
      aQuery({ sql: "s", duplicate: true }),
    ];

    const group = groupOf(queryItems(queries, { ...none, onlyDuplicates: true }));

    expect(group.anchor).toBe(0);
  });
});

describe("the order of the rows", () => {
  test("slowest sorts a group by its total time", () => {
    const items = queryItems(loop, { ...none, order: "duration" });

    expect(labels(items)).toEqual(["select two", `${shape} x3`, "select one"]);
  });

  test("slowest sorts the queries inside a group by their own time", () => {
    const group = groupOf(queryItems(loop, none));

    expect(membersOf(group, "duration").map((row) => row.index)).toEqual([3, 1, 4]);
  });

  test("in order keeps the queries inside a group in the order of the record", () => {
    const group = groupOf(queryItems(loop, none));

    expect(membersOf(group, "time").map((row) => row.index)).toEqual([1, 3, 4]);
  });

  test("a single row weighs its own time and a group its total", () => {
    const [one, group] = queryItems(loop, none);

    expect([timeOf(one), timeOf(group)]).toEqual([2, 3]);
  });

  test("the bar scale is the longest row of the level, and never zero", () => {
    expect([longestTime(queryItems(loop, none)), longestTime([])]).toEqual([9, 0.001]);
  });
});

describe("the key of a group", () => {
  test("holds the request and the first query", () => {
    expect(groupKey(12, 3)).toBe("12:3");
  });
});
