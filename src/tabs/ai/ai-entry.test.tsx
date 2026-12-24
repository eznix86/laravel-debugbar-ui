import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aSpan, aUsage } from "~/testing/ai.ts";
import { AiEntry } from "~/tabs/ai/ai-entry.tsx";

describe("an AI entry", () => {
  test("names the agent with its provider, model and duration", async () => {
    const spans = [aSpan({ kind: "agent", name: "Help", duration_ms: 800 })];

    const screen = await render(<AiEntry spans={spans} index={0} />);

    expect(screen.container.querySelector("header")?.textContent).toBe(
      "AgentHelplocal · demo-model800ms",
    );
  });

  test("shows the facts of the run", async () => {
    const spans = [
      aSpan({ kind: "agent", usage: aUsage(900, 120, 300, 10), finish_reason: "stop" }),
    ];

    const screen = await render(<AiEntry spans={spans} index={0} />);

    await expect.element(screen.getByText("Reasoning")).toBeVisible();
    await expect.element(screen.getByText("stop")).toBeVisible();
  });

  test("shows no facts list when there is nothing to say", async () => {
    const spans = [aSpan({ kind: "agent" })];

    const screen = await render(<AiEntry spans={spans} index={0} />);

    expect(screen.container.querySelector("dl")).toBeNull();
  });

  test("shows the error of a failed run", async () => {
    const spans = [aSpan({ kind: "agent", error: "provider down" })];

    const screen = await render(<AiEntry spans={spans} index={0} />);

    await expect.element(screen.getByText("provider down")).toBeVisible();
  });

  test("shows the calls of the run", async () => {
    const spans = [aSpan({ kind: "agent" }), aSpan({ name: "answer", parent: 0 })];

    const screen = await render(<AiEntry spans={spans} index={0} />);

    await expect.element(screen.getByRole("cell", { name: /answer/ })).toBeVisible();
  });

  test("names a media span by its own name", async () => {
    const spans = [aSpan({ kind: "image", name: "Cover image" })];

    const screen = await render(<AiEntry spans={spans} index={0} />);

    await expect.element(screen.getByTitle("Cover image")).toBeInTheDocument();
  });

  test("a span with no duration shows no time", async () => {
    const spans = [aSpan({ kind: "agent", duration_ms: null })];

    const screen = await render(<AiEntry spans={spans} index={0} />);

    expect(screen.container.querySelector("header")?.textContent).toBe(
      "Agentdemo-modellocal · demo-model",
    );
  });
});
