import { describe, expect, test } from "vite-plus/test";

import {
  historyItems,
  localSummaries,
  moveActive,
  rowTitle,
  type HistoryItem,
} from "~/layouts/request-picker/history-items.ts";
import { createRuntime } from "~/store/state.ts";
import { anEntry, aQuery, aRecord } from "~/testing/bar.tsx";

function runtime(order: number[], records: Record<number, ReturnType<typeof aRecord> | null> = {}) {
  const state = createRuntime(0);
  state.order = order;
  for (const [id, record] of Object.entries(records)) state.records.set(Number(id), record);
  return state;
}

describe("local summaries", () => {
  test("lists the newest request first", () => {
    const state = runtime([1, 2], { 1: aRecord(), 2: aRecord() });

    const ids = localSummaries(state).map((item) => item.id);

    expect(ids).toEqual([2, 1]);
  });

  test("a request still loading is a loading row", () => {
    const state = runtime([1], { 1: null });

    const [item] = localSummaries(state);

    expect(item).toEqual({ id: 1, loading: true });
  });

  test("a request that is gone is a loading row", () => {
    const state = createRuntime(0);
    state.order = [1];
    state.records.set(1, { missing: 404 });

    const [item] = localSummaries(state);

    expect(item.loading).toBe(true);
  });

  test("counts the queries and exceptions of a loaded record", () => {
    const record = aRecord([anEntry("exceptions", "boom")], {
      queries: [aQuery({ duration_ms: 1 }), aQuery({ duration_ms: 2 })],
    });
    const state = runtime([1], { 1: record });

    const [item] = localSummaries(state);

    expect(item).toMatchObject({ queries: 2, exceptions: 1, method: "GET", uri: "/orders" });
  });
});

describe("history items", () => {
  test("shows the loaded history", () => {
    const state = { ...runtime([]), menuQuery: "" };
    state.history = { ...state.history, items: [{ id: 5 }, { id: 4 }] };

    const ids = historyItems(state).map((item) => item.id);

    expect(ids).toEqual([5, 4]);
  });

  test("shows the local requests while the first page loads", () => {
    const state = runtime([1], { 1: aRecord() });
    state.history = { ...state.history, loading: true };

    const ids = historyItems(state).map((item) => item.id);

    expect(ids).toEqual([1]);
  });

  test("shows the local requests when the history failed", () => {
    const state = runtime([1], { 1: aRecord() });
    state.history = { ...state.history, error: "failed" };

    const ids = historyItems(state).map((item) => item.id);

    expect(ids).toEqual([1]);
  });

  test("filters the local requests by the search text", () => {
    const state = runtime([1, 2], {
      1: aRecord([], { uri: "/orders" }),
      2: aRecord([], { uri: "/cart" }),
    });
    state.history = { ...state.history, error: "failed" };
    state.menuQuery = "CART";

    const ids = historyItems(state).map((item) => item.id);

    expect(ids).toEqual([2]);
  });

  test("shows nothing when the history is forbidden", () => {
    const state = runtime([1], { 1: aRecord() });
    state.history = { ...state.history, error: "forbidden", items: [{ id: 9 }] };

    const items = historyItems(state);

    expect(items).toEqual([]);
  });
});

describe("moving the active row", () => {
  test.each([
    [[1, 2, 3], 1, 1, 2],
    [[1, 2, 3], 3, 1, 3],
    [[1, 2, 3], 1, -1, 1],
    [[1, 2, 3], 2, "first", 1],
    [[1, 2, 3], 2, "last", 3],
    [[1, 2, 3], null, 1, 1],
  ] as const)("ids %j from %s by %s gives %s", (ids, active, step, expected) => {
    const result = moveActive([...ids], active, step);

    expect(result).toBe(expected);
  });

  test("with no rows the active one stays", () => {
    const result = moveActive([], 4, 1);

    expect(result).toBe(4);
  });
});

describe("a row title", () => {
  test("joins the id, method, uri and address", () => {
    const item: HistoryItem = {
      id: 7,
      method: "GET",
      uri: "/orders",
      status: 200,
      duration_ms: 1,
      ip: "10.0.0.1",
    };

    const title = rowTitle(item);

    expect(title).toBe("#7 GET /orders from 10.0.0.1");
  });
});
