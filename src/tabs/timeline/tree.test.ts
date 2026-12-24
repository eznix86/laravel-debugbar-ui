import { describe, expect, test } from "vite-plus/test";

import { requestItem, timelineItems } from "~/tabs/timeline/build-items.ts";
import {
  buildTree,
  flattenTree,
  percent,
  repeatedLabels,
  selfTime,
  slowestOf,
} from "~/tabs/timeline/tree.ts";
import type { TimelineItem } from "~/tabs/timeline/timeline-item.ts";
import { aRecord } from "~/testing/bar.tsx";

const measure = (label: string, start_ms: number, duration_ms: number) => ({
  label,
  start_ms,
  duration_ms,
});

const record = aRecord([], {
  duration_ms: 100,
  measures: [
    measure("a", 0, 60),
    measure("a1", 5, 10),
    measure("a2", 20, 20),
    measure("a2x", 22, 5),
    measure("b", 70, 20),
  ],
});

const items = timelineItems(record, false);
const tree = buildTree(requestItem(record), items);

describe("the tree of a timeline", () => {
  test("the request is the root and the top items are its children", () => {
    expect(tree.children.map((node) => node.item.label)).toEqual(["a", "b"]);
  });

  test("an item sits under the shortest item that contains it", () => {
    const a = tree.children[0];

    expect(a.children.map((node) => node.item.label)).toEqual(["a1", "a2"]);
    expect(a.children[1].children.map((node) => node.item.label)).toEqual(["a2x"]);
  });

  test("each node keeps the position of its item, the request being 0", () => {
    expect(tree.children[1].index).toBe(5);
  });
});

describe("the rows of the tree", () => {
  const shape = (closed: string[] = []) =>
    flattenTree(tree, 9, new Set(closed)).map((row) => [row.node.item.label, row.key, row.lines]);

  test("lists the nodes depth first with the guides of each one", () => {
    expect(shape()).toEqual([
      ["Request", "9:0", []],
      ["a", "9:1", ["is-elbow"]],
      ["a1", "9:2", ["is-line", "is-elbow"]],
      ["a2", "9:3", ["is-line", "is-elbow is-last"]],
      ["a2x", "9:4", ["is-line", "", "is-elbow is-last"]],
      ["b", "9:5", ["is-elbow is-last"]],
    ]);
  });

  test("a closed node hides what is under it", () => {
    expect(shape(["9:1"]).map((row) => row[0])).toEqual(["Request", "a", "b"]);
  });

  test("the guide of an open branch continues under its earlier children", () => {
    const rows = flattenTree(tree, 9, new Set());

    expect(rows.map((row) => row.open)).toEqual([true, true, true, true, true, true]);
    expect(rows[2].lines[0]).toBe("is-line");
  });

  test("closing the request leaves only the request", () => {
    expect(shape(["9:0"]).map((row) => row[0])).toEqual(["Request"]);
  });

  test("a row says whether it is open", () => {
    const rows = flattenTree(tree, 9, new Set(["9:1"]));

    expect(rows.map((row) => row.open)).toEqual([true, false, true]);
  });
});

describe("the self time of a node", () => {
  const request = tree.children[0];

  test("is what the children do not cover", () => {
    expect(selfTime(request.item, request.children)).toBe(60 - 10 - 20);
  });

  test("is nothing for a node without children", () => {
    expect(selfTime(request.children[0].item, [])).toBeNull();
  });

  test("a child that sticks out counts only inside its parent", () => {
    const parent: TimelineItem = {
      label: "p",
      kind: "measure",
      start_ms: 0,
      duration_ms: 10,
      params: [],
    };
    const child: TimelineItem = {
      label: "c",
      kind: "measure",
      start_ms: 8,
      duration_ms: 10,
      params: [],
    };

    expect(selfTime(parent, [{ item: child, index: 1, children: [] }])).toBe(8);
  });

  test("a self time under 0.005 ms is not shown", () => {
    const parent: TimelineItem = {
      label: "p",
      kind: "measure",
      start_ms: 0,
      duration_ms: 10,
      params: [],
    };
    const child: TimelineItem = {
      label: "c",
      kind: "measure",
      start_ms: 0,
      duration_ms: 9.999,
      params: [],
    };

    expect(selfTime(parent, [{ item: child, index: 1, children: [] }])).toBeNull();
  });
});

describe("the slowest item", () => {
  test("is the longest timed item", () => {
    expect(slowestOf(items)?.label).toBe("a");
  });

  test("is none when there is only one timed item", () => {
    expect(slowestOf(items.slice(0, 1))).toBeNull();
  });

  test("the first item wins a tie", () => {
    const tied = timelineItems(
      aRecord([], { measures: [measure("first", 0, 5), measure("second", 10, 5)] }),
      false,
    );

    expect(slowestOf(tied)?.label).toBe("first");
  });

  test("a middleware or a handler is never the slowest", () => {
    const withPhase = timelineItems(
      aRecord([], {
        phases: [{ kind: "handler", start_ms: 0, duration_ms: 90 }],
        measures: [measure("m", 1, 5), measure("n", 10, 6)],
      }),
      false,
    );

    expect(slowestOf(withPhase)?.label).toBe("n");
  });
});

describe("a share of the request", () => {
  test.each([
    [50, 100, "50%"],
    [5, 100, "5.0%"],
    [0.4, 100, "0.4%"],
    [9.99, 100, "10.0%"],
    [10, 100, "10%"],
    [100, 100, "100%"],
  ])("%f of %f is %s", (value, total, text) => {
    expect(percent(value, total)).toBe(text);
  });
});

describe("repeated labels", () => {
  test("lists a label that occurs twice with its count and total, longest total first", () => {
    const repeated = repeatedLabels(
      timelineItems(
        aRecord([], {
          measures: [
            measure("x", 0, 1),
            measure("y", 5, 4),
            measure("y", 20, 4),
            measure("x", 30, 1),
            measure("z", 40, 9),
          ],
        }),
        false,
      ),
    );

    expect(repeated.map((group) => [group.label, group.count, group.total])).toEqual([
      ["y", 2, 8],
      ["x", 2, 2],
    ]);
  });

  test("a label that occurs once is not listed", () => {
    expect(repeatedLabels(items)).toEqual([]);
  });
});
