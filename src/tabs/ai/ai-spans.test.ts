import { describe, expect, test } from "vite-plus/test";

import { aSpan, aUsage } from "~/testing/ai.ts";
import {
  aiDetails,
  aiDuration,
  aiNotes,
  aiFinish,
  aiItems,
  aiKind,
  aiMedia,
  aiMediaKind,
  aiSummary,
  aiUsage,
  aiTree,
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
});

describe("the usage of a span", () => {
  test("an agent without usage adds up the usage of its model calls", () => {
    expect(aiUsage(run, 0)).toEqual({ ...aUsage(900, 120, 300, 10), cache_write_tokens: 0 });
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

    expect(summary).toEqual({
      facts: ["100ms", "1.0K tokens", "2 model calls", "1 tool call"],
      errors: 0,
    });
  });

  test("an agent that failed because of a failed call is one error, not two", () => {
    const spans = [
      aSpan({ kind: "agent", error: "run failed" }),
      aSpan({ parent: 0, error: "rate limited", start_ms: 1 }),
    ];

    expect(aiSummary(spans).errors).toBe(1);
  });

  test("leaves out what the run does not have", () => {
    const spans = [aSpan({ kind: "image", duration_ms: 900 })];

    expect(aiSummary(spans).facts).toEqual(["900ms"]);
  });
});

describe("the tree of calls", () => {
  const names = (nodes: ReturnType<typeof aiTree>): unknown[] =>
    nodes.map((node) => [node.item.name, names(node.children)]);

  test("puts each call under its caller, in the order they started", () => {
    const spans = [
      aSpan({ name: "agent", kind: "agent", start_ms: 10 }),
      aSpan({ name: "second", parent: 0, start_ms: 30 }),
      aSpan({ name: "first", parent: 0, start_ms: 20 }),
      aSpan({ name: "nested", parent: 1, start_ms: 31 }),
      aSpan({ name: "before", start_ms: 1 }),
    ];

    expect(names(aiTree(spans))).toEqual([
      ["before", []],
      [
        "agent",
        [
          ["first", []],
          ["second", [["nested", []]]],
        ],
      ],
    ]);
  });

  test("a call whose caller is missing stays visible", () => {
    const spans = [aSpan({ name: "orphan", parent: 7 })];

    expect(names(aiTree(spans))).toEqual([["orphan", []]]);
  });
});

describe("the notes of a call", () => {
  test("an agent tells how it finished and what its calls used", () => {
    expect(aiNotes(run, 0)).toBe("stop · 300 cached tokens · 10 reasoning tokens");
  });

  test("a call with nothing to add has no notes", () => {
    const spans = [aSpan({ kind: "tool", usage: aUsage(5, 3) })];

    expect(aiNotes(spans, 0)).toBe("");
  });

  test.each([
    [
      { inputs: 12, dimensions: 1536, cache_hits: 9, cache_misses: 3 },
      "12 inputs · 9 from cache · 1536 dimensions",
    ],
    [{ inputs: 1, cache_hits: 0 }, "1 input · 0 from cache"],
    [{ questions: 3 }, "3 questions"],
    [{ images: 2 }, "2 images"],
    [{ mime_type: "audio/mpeg", bytes: 184320 }, "audio/mpeg · 180 KB"],
    [{ segments: 14, audio_seconds: 65 }, "14 segments · 1m 05s of audio"],
  ])("%j reads as %s", (details, expected) => {
    expect(aiNotes([aSpan({ kind: "embeddings", details })], 0)).toBe(expected);
  });

  test("an agent adds up the tokens its calls wrote to the cache", () => {
    const wrote = { ...aUsage(5, 3), cache_write_tokens: 40 };
    const spans = [
      aSpan({ kind: "agent" }),
      aSpan({ parent: 0, usage: wrote }),
      aSpan({ parent: 0, usage: wrote }),
      aSpan({ parent: 0, usage: aUsage(5, 3) }),
    ];

    expect(aiNotes(spans, 0)).toBe("80 tokens written to cache");
  });

  test("lists failovers and approvals", () => {
    const spans = [aSpan({ failovers: ["a", "b"], approvals: ["x", "y"] })];

    expect(aiNotes(spans, 0)).toBe("failover: a; b · waiting for approval: x, y");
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

describe("AI details", () => {
  test("embeddings show inputs, dimensions and cache counts", () => {
    const details = { inputs: 12, dimensions: 1536, cache_hits: 9, cache_misses: 3 };

    expect(aiDetails(details)).toEqual([
      ["Inputs", 12],
      ["Dimensions", 1536],
      ["Cached inputs", 9],
      ["Not cached", 3],
    ]);
  });

  test("audio shows its format and a readable size", () => {
    const details = { mime_type: "audio/mpeg", bytes: 184320 };

    expect(aiDetails(details)).toEqual([
      ["Format", "audio/mpeg"],
      ["Size", "180 KB"],
    ]);
  });

  test("a transcription shows its segments and a readable length", () => {
    const details = { segments: 14, audio_seconds: 65 };

    expect(aiDetails(details)).toEqual([
      ["Segments", 14],
      ["Audio length", "1m 05s"],
    ]);
  });

  test("not cached stays out when the cache hits are unknown", () => {
    const details = { inputs: 4, cache_misses: 4 };

    expect(aiDetails(details)).toEqual([["Inputs", 4]]);
  });

  test.each([[null], [undefined], [{}]])("%j gives no rows", (details) => {
    expect(aiDetails(details)).toEqual([]);
  });

  test("the timeline parameters of an image include its count", () => {
    const [item] = aiItems({ ai: [aSpan({ kind: "image", details: { images: 2 } })] });

    expect(item.params).toContainEqual(["Images", 2]);
  });

  test("a stored span without details still loads", () => {
    const span = aSpan({ kind: "image" });
    delete span.details;

    expect(aiItems({ ai: [span] })[0].params.map(([label]) => label)).not.toContain("Images");
  });

  test.each([
    ["embeddings", "embeddings"],
    ["classification", "classification"],
    ["image", "image"],
    ["audio", "audio"],
    ["transcription", "transcription"],
    ["video", undefined],
    ["model", undefined],
    [undefined, undefined],
  ])("%s has the media kind %s", (kind, expected) => {
    expect(aiMediaKind(kind)).toBe(expected);
  });
});
