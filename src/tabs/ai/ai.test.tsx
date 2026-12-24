import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aSpan, aUsage } from "~/testing/ai.ts";
import { aRecord, barWith } from "~/testing/bar.tsx";
import { AiTab } from "~/tabs/ai/ai.tsx";
import type { AiSpan } from "~/types/record.ts";

const spans = [
  aSpan({ kind: "agent", name: "HelpAgent", duration_ms: 800, start_ms: 1 }),
  aSpan({
    name: "answer",
    parent: 0,
    start_ms: 2,
    duration_ms: 300,
    usage: aUsage(500, 60),
    finish_reason: "stop",
  }),
  aSpan({ kind: "tool", name: "lookup_order", parent: 0, start_ms: 303, duration_ms: 100 }),
];

async function show(ai: AiSpan[]) {
  const record = aRecord([], { ai });
  const { wrapper, store } = barWith({ record });
  const screen = await render(<AiTab record={record} />, { wrapper });
  const rows = () =>
    [...screen.container.querySelectorAll("tbody tr")].map((row) =>
      [...row.querySelectorAll("td")].map((cell) => cell.textContent),
    );
  return { screen, store, rows };
}

const icon = (container: Element) => container.querySelector(".dbb-tl-icon")!;

describe("the AI tab", () => {
  test("sums up the run in one line", async () => {
    const { screen } = await show(spans);

    expect(screen.container.querySelector("p")?.textContent).toBe(
      "800ms · 560 tokens · 1 model call · 1 tool call",
    );
  });

  test("tells how many calls failed", async () => {
    const { screen } = await show([aSpan({ kind: "image", error: "quota exceeded" })]);

    expect(screen.container.querySelector("p")?.textContent).toBe("10ms · 1 error");
  });

  test("gives every call one row, with its tokens and its duration", async () => {
    const { rows } = await show(spans);

    expect(rows()).toEqual([
      [expect.stringContaining("HelpAgent"), "", "500", "60", "800ms"],
      [expect.stringContaining("answer"), "stop", "500", "60", "300ms"],
      [expect.stringContaining("lookup_order"), "", "", "", "100ms"],
    ]);
  });

  test("shows the error in the row of the call that failed", async () => {
    const { rows } = await show([aSpan({ kind: "image", name: "Cover", error: "quota exceeded" })]);

    expect(rows()[0][1]).toBe("quota exceeded");
  });

  test("a call without a duration shows no time", async () => {
    const { rows } = await show([aSpan({ duration_ms: null })]);

    expect(rows()[0][4]).toBe("");
  });

  test("names the provider and the model of a call once", async () => {
    const { screen } = await show([
      aSpan({ kind: "agent", name: "HelpAgent", provider: "local", model: "large" }),
      aSpan({ name: "large", provider: "local", model: "large", parent: 0 }),
      aSpan({ name: "large", provider: "backup", model: "large", parent: 0 }),
    ]);

    const sources = [...screen.container.querySelectorAll(".dbb-ai-call")].map(
      (call) => call.querySelector(".dbb-tl-driver")?.textContent,
    );

    expect(sources).toEqual(["local · large", undefined, "backup"]);
  });

  test("an agent can be closed", async () => {
    const { screen, rows } = await show(spans);

    await screen.getByRole("button", { name: "Collapse HelpAgent" }).click();

    await expect.poll(rows).toHaveLength(1);
  });

  test("a closed agent can be opened again", async () => {
    const { screen, rows } = await show(spans);
    await screen.getByRole("button", { name: "Collapse HelpAgent" }).click();

    await screen.getByRole("button", { name: "Expand HelpAgent" }).click();

    await expect.poll(rows).toHaveLength(3);
  });

  test("shows text from a record as text, not as markup", async () => {
    const hostile = '<img src=x onerror="window.pwned = true">';

    const { screen } = await show([aSpan({ kind: "agent", name: hostile, error: hostile })]);

    expect(screen.container.querySelector("img")).toBeNull();
  });
});

describe("the icon of a call", () => {
  test.each([
    ["embeddings", "Embeddings"],
    ["classification", "Classification"],
    ["image", "Image"],
    ["audio", "Audio"],
    ["transcription", "Transcription"],
    ["video", "Job"],
  ])("a %s call has the icon named %s, in the colour of the model", async (kind, name) => {
    const { screen } = await show([aSpan({ kind, name: "Job" })]);

    expect(icon(screen.container).getAttribute("title")).toBe(name);
    expect(icon(screen.container).classList.contains("is-model")).toBe(true);
  });

  test("each kind draws a different icon", async () => {
    const kinds = ["embeddings", "classification", "image", "audio", "transcription", "model"];

    const { screen } = await show(kinds.map((kind) => aSpan({ kind })));

    const drawn = [...screen.container.querySelectorAll(".dbb-tl-icon svg")].map(
      (svg) => svg.innerHTML,
    );
    expect(new Set(drawn).size).toBe(kinds.length);
  });
});

describe("what a call sent and got back", () => {
  const model = aSpan({
    name: "large",
    content: {
      earlier: 2,
      input: [{ label: "User", value: "Where is my order?" }],
      output: [{ label: "Tool call: find_order", value: { order: 7 } }],
    },
  });
  const tool = aSpan({
    kind: "tool",
    name: "find_order",
    error: "database is down",
    content: { input: [{ label: "Arguments", value: { order: 7 } }], output: [] },
  });

  async function open(span: AiSpan) {
    const { screen } = await show([span]);
    await screen.getByRole("button", { name: `Show the input and output of ${span.name}` }).click();
    await expect.element(screen.getByRole("heading", { name: "Input" })).toBeVisible();
    return screen;
  }

  const sides = (container: Element) =>
    [...container.querySelectorAll(".dbb-ai-side")].map((side) =>
      [...side.querySelectorAll("h5, pre, p")].map((part) => part.textContent),
    );

  test("stays closed until it is asked for", async () => {
    const { screen } = await show([model]);

    expect(sides(screen.container)).toEqual([]);
  });

  test("a call without content offers nothing to open", async () => {
    const { screen } = await show([aSpan()]);

    expect(screen.container.querySelector("button")).toBeNull();
  });

  test("a model call shows its messages and its answer, each with its label", async () => {
    const screen = await open(model);

    expect(sides(screen.container)).toEqual([
      ["User", "Where is my order?"],
      ["Tool call: find_order", '{\n  "order": 7\n}'],
    ]);
  });

  test("a model call tells how many earlier messages it also sent", async () => {
    const screen = await open(model);

    await expect.element(screen.getByText(/^2 earlier messages were also sent/)).toBeVisible();
  });

  test("a tool shows its input, and says when no output was recorded", async () => {
    const screen = await open(tool);

    expect(sides(screen.container)).toEqual([['{\n  "order": 7\n}'], ["Not recorded"]]);
  });

  test("can be closed again", async () => {
    const screen = await open(tool);

    await screen.getByRole("button", { name: "Hide the input and output of find_order" }).click();

    await expect.poll(() => sides(screen.container)).toEqual([]);
  });

  test("shows a message as text, not as markup", async () => {
    const value = '<img src=x onerror="window.pwned = true">';

    const screen = await open(aSpan({ content: { input: [{ label: value, value }], output: [] } }));

    expect(screen.container.querySelector("img")).toBeNull();
  });
});
