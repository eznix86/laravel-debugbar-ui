import { describe, expect, test } from "vite-plus/test";

import { groupViews, paramsText } from "~/tabs/views/group-views.ts";
import { aView } from "~/testing/bar.tsx";

describe("grouping view renders", () => {
  test("two renders of one view and file make one row counted twice", () => {
    const entries = [
      aView("orders.index", { file: "a.html" }),
      aView("orders.index", { file: "a.html" }),
    ];

    const groups = groupViews(entries);

    expect(groups.map((group) => [group.name, group.count])).toEqual([["orders.index", 2]]);
  });

  test("the same view name from two files makes two rows", () => {
    const entries = [aView("card", { file: "a.html" }), aView("card", { file: "b.html" })];

    const groups = groupViews(entries);

    expect(groups.map((group) => group.file)).toEqual(["a.html", "b.html"]);
  });

  test("the first render sets the start time", () => {
    const entries = [aView("card", { at_ms: 5 }), aView("card", { at_ms: 9 })];

    const [group] = groupViews(entries);

    expect(group.first).toBe(5);
  });

  test("durations of all renders add up", () => {
    const entries = [aView("card", { duration_ms: 1.5 }), aView("card", { duration_ms: 2 })];

    const [group] = groupViews(entries);

    expect([group.total, group.timed]).toEqual([3.5, true]);
  });

  test("a view with no duration is not timed", () => {
    const entries = [aView("card", { duration_ms: null })];

    const [group] = groupViews(entries);

    expect(group.timed).toBe(false);
  });

  test("the last params and the last data win", () => {
    const entries = [
      aView("card", { params: "1", value: { a: 1 } }),
      aView("card", { params: "2", value: { a: 2 } }),
    ];

    const [group] = groupViews(entries);

    expect([group.params, group.data]).toEqual(["2", { a: 2 }]);
  });

  test("a render without data keeps the data of an earlier render", () => {
    const entries = [aView("card", { value: { a: 1 } }), aView("card")];

    const [group] = groupViews(entries);

    expect(group.data).toEqual({ a: 1 });
  });

  test("a render with no view field takes its name from the message", () => {
    const entries = [{ ...aView("x"), fields: [], message: "orders.summary" }];

    const [group] = groupViews(entries);

    expect(group.name).toBe("orders.summary");
  });
});

describe("params text", () => {
  test.each([
    ["1", "1 param"],
    ["2", "2 params"],
    ["0", "0 params"],
  ])("%s reads %s", (params, expected) => {
    const text = paramsText(params);

    expect(text).toBe(expected);
  });
});
