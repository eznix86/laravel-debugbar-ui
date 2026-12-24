import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aSpan, aUsage } from "~/testing/ai.ts";
import { aRecord } from "~/testing/bar.tsx";
import { AiTab } from "~/tabs/ai/ai.tsx";

const spans = [
  aSpan({ kind: "agent", name: "HelpAgent", duration_ms: 800, start_ms: 1 }),
  aSpan({
    parent: 0,
    start_ms: 2,
    duration_ms: 300,
    usage: aUsage(500, 60),
    finish_reason: "stop",
  }),
  aSpan({ kind: "tool", name: "lookup_order", parent: 0, start_ms: 303, duration_ms: 100 }),
];

const show = (ai: typeof spans) => render(<AiTab record={aRecord([], { ai })} />);

const rowOf = (screen: Awaited<ReturnType<typeof show>>, name: string) =>
  screen.getByText(name, { exact: true }).element().parentElement!;

describe("the AI tab", () => {
  test("summarises the run", async () => {
    const screen = await show(spans);

    expect(rowOf(screen, "LLM calls").textContent).toBe("LLM calls1");
    expect(rowOf(screen, "Tool calls").textContent).toBe("Tool calls1");
  });

  test("shows the tokens of the run in short form", async () => {
    const screen = await show(spans);

    expect(rowOf(screen, "Tokens").textContent).toBe("Tokens560");
  });

  test("shows one entry for each agent", async () => {
    const screen = await show(spans);

    await expect.element(screen.getByText("HelpAgent")).toBeVisible();
  });

  test("lists the tool calls inside the entry of the agent", async () => {
    const screen = await show(spans);

    await expect.element(screen.getByRole("cell", { name: /lookup_order/ })).toBeVisible();
  });

  test("shows no error count in red when nothing failed", async () => {
    const screen = await show(spans);

    expect(
      screen.getByText("Errors").element().parentElement?.classList.contains("is-failed"),
    ).toBe(false);
  });

  test("marks the error count when a call failed", async () => {
    const failed = [spans[0], aSpan({ kind: "tool", name: "send", parent: 0, error: "no" })];

    const screen = await show(failed);

    expect(
      screen.getByText("Errors").element().parentElement?.classList.contains("is-failed"),
    ).toBe(true);
  });

  test("shows a run that has no usage", async () => {
    const screen = await show([aSpan({ kind: "agent", name: "Bare" })]);

    expect(rowOf(screen, "Tokens").textContent).toBe("Tokens0");
  });

  test("shows an AI name from the record as text, not as markup", async () => {
    const hostile = '<img src=x onerror="window.pwned = true">';

    const screen = await show([aSpan({ kind: "agent", name: hostile })]);

    expect(screen.container.querySelector("img")).toBeNull();
  });
});
