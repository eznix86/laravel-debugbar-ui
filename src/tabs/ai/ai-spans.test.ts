import { describe, expect, test } from "vite-plus/test";

import { aSpan, aUsage } from "~/testing/ai.ts";
import {
  aiDuration,
  aiEntryFacts,
  aiFinish,
  aiItems,
  aiKind,
  aiMedia,
  aiSummary,
  aiUsage,
  isEntry,
} from "~/tabs/ai/ai-spans.ts";

const run = [
  aSpan({ kind: "agent", name: "Help", start_ms: 0, duration_ms: 100, finish_reason: "model" }),
  aSpan({
    parent: 0,
    start_ms: 1,
    duration_ms: 30,
    usage: aUsage(500, 60, 0, 0),
    finish_reason: "tool calls",
  }),
  aSpan({ kind: "tool", name: "lookup", parent: 0, start_ms: 32, duration_ms: 10, model: "" }),
  aSpan({
    parent: 0,
    start_ms: 45,
    duration_ms: 40,
    usage: aUsage(400, 60, 300, 10),
    finish_reason: "stop",
  }),
];

describe("the kind of a span", () => {
  test.each([
    ["agent", "agent"],
    ["tool", "tool"],
    ["model", "model"],
    ["image", "model"],
  ])("%s is drawn as %s", (kind, expected) => {
    expect(aiKind(aSpan({ kind }))).toBe(expected);
  });

  test.each([
    ["agent", false],
    ["model", false],
    ["tool", false],
    ["image", true],
    ["embedding", true],
  ])("%s media is %s", (kind, expected) => {
    expect(aiMedia(aSpan({ kind }))).toBe(expected);
  });

  test.each([
    ["agent", true],
    ["image", true],
    ["model", false],
    ["tool", false],
  ])("%s gets its own entry: %s", (kind, expected) => {
    expect(isEntry(aSpan({ kind }))).toBe(expected);
  });
});

describe("the usage of a span", () => {
  test("an agent without usage adds up the usage of its model calls", () => {
    expect(aiUsage(run, 0)).toEqual(aUsage(900, 120, 300, 10));
  });

  test("a model call keeps its own usage", () => {
    expect(aiUsage(run, 1)).toEqual(aUsage(500, 60, 0, 0));
  });

  test("an agent with no model call that has usage has none", () => {
    expect(aiUsage([run[0], run[2]], 0)).toBeNull();
  });

  test("an agent with its own usage keeps it", () => {
    const spans = [aSpan({ kind: "agent", usage: aUsage(7, 3) }), run[1]];

    expect(aiUsage(spans, 0)).toEqual(aUsage(7, 3));
  });
});

describe("the finish reason of a span", () => {
  test("an agent that finished with model takes the reason of its last call", () => {
    expect(aiFinish(run, 0)).toBe("stop");
  });

  test("another reason is kept", () => {
    expect(aiFinish(run, 1)).toBe("tool calls");
  });

  test("an agent with model and no call that has a reason keeps model", () => {
    expect(aiFinish([run[0]], 0)).toBe("model");
  });
});

describe("the summary", () => {
  test("counts the calls and adds up the tokens", () => {
    const summary = aiSummary(run);

    expect(summary).toEqual([
      ["Duration", "100ms"],
      ["Tokens", "1.0K"],
      ["LLM calls", 2],
      ["Tool calls", 1],
      ["Errors", 0],
    ]);
  });

  test("an agent that failed because of a failed call is one error, not two", () => {
    const spans = [
      aSpan({ kind: "agent", error: "run failed" }),
      aSpan({ parent: 0, error: "rate limited", start_ms: 1 }),
    ];

    const errors = aiSummary(spans).find(([key]) => key === "Errors");

    expect(errors).toEqual(["Errors", 1]);
  });

  test("an empty run shows zeros", () => {
    expect(aiSummary([])).toEqual([
      ["Duration", "0.00ms"],
      ["Tokens", "0"],
      ["LLM calls", 0],
      ["Tool calls", 0],
      ["Errors", 0],
    ]);
  });
});

describe("the facts of an entry", () => {
  test("lists tokens and the finish reason of the run", () => {
    expect(aiEntryFacts(run, 0)).toEqual([
      ["Input", 900],
      ["Output", 120],
      ["Cached", 300],
      ["Reasoning", 10],
      ["Finish", "stop"],
    ]);
  });

  test("leaves out cached and reasoning tokens when they are zero", () => {
    const spans = [aSpan({ kind: "agent", usage: aUsage(5, 3), finish_reason: "stop" })];

    const keys = aiEntryFacts(spans, 0).map(([key]) => key);

    expect(keys).toEqual(["Input", "Output", "Finish"]);
  });

  test("names the tool that called a span", () => {
    const spans = [aSpan({ kind: "tool", name: "ask" }), aSpan({ kind: "agent", parent: 0 })];

    expect(aiEntryFacts(spans, 1)).toEqual([["Called by tool", "ask"]]);
  });

  test("lists failovers and approvals", () => {
    const spans = [aSpan({ kind: "agent", failovers: ["a", "b"], approvals: ["x", "y"] })];

    expect(aiEntryFacts(spans, 0)).toEqual([
      ["Failover", "a; b"],
      ["Waiting for approval", "x, y"],
    ]);
  });
});

describe("the duration text", () => {
  test("is empty for a span that has no duration", () => {
    expect(aiDuration(aSpan({ duration_ms: null }))).toBe("");
  });

  test("is formatted for a span that has one", () => {
    expect(aiDuration(aSpan({ duration_ms: 350 }))).toBe("350ms");
  });
});

describe("the items for the Timeline", () => {
  const items = aiItems({ ai: run });

  test("makes one item for each span", () => {
    expect(items.map((item) => item.label)).toEqual(["Help", "demo-model", "lookup", "demo-model"]);
  });

  test("an agent shows its provider and model, a model call only its provider, a tool nothing", () => {
    expect(items.map((item) => item.driver)).toEqual(["local · demo-model", "local", "", "local"]);
  });

  test("an agent counts the tokens of its calls and a tool counts none", () => {
    expect(items.map((item) => item.tokens)).toEqual([1020, 560, 0, 460]);
  });

  test("a tool with usage still counts no tokens", () => {
    const [tool] = aiItems({ ai: [aSpan({ kind: "tool", usage: aUsage(5, 5) })] });

    expect(tool.tokens).toBe(0);
  });

  test("links a call to the agent that made it", () => {
    expect(items[1].within).toBe(items[0]);
  });

  test("a span with no duration is a dot", () => {
    const [dot] = aiItems({ ai: [aSpan({ duration_ms: null })] });

    expect([dot.dot, dot.duration_ms]).toEqual([true, 0]);
  });

  test("the parameters leave out empty values and zero token counts", () => {
    const [, call] = items;

    expect(call.params).toEqual([
      ["Provider", "local"],
      ["Model", "demo-model"],
      ["Input tokens", 500],
      ["Output tokens", 60],
      ["Finish reason", "tool calls"],
    ]);
  });

  test("a record without AI gives no items", () => {
    expect(aiItems({})).toEqual([]);
  });
});
