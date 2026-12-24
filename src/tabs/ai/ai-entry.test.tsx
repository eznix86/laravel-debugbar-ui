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

  test("names a span of an unknown kind by its own name", async () => {
    const spans = [aSpan({ kind: "video", name: "Cover image" })];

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

describe("an AI entry for media", () => {
  test.each([
    ["embeddings", "Embeddings"],
    ["classification", "Classification"],
    ["image", "Image"],
    ["audio", "Audio"],
    ["transcription", "Transcription"],
  ])("a %s call has the icon named %s", async (kind, name) => {
    const spans = [aSpan({ kind, name: "Job" })];

    const screen = await render(<AiEntry spans={spans} index={0} />);

    expect(screen.container.querySelector(".dbb-tl-icon")?.getAttribute("title")).toBe(name);
  });

  test("each media kind draws a different icon", async () => {
    const kinds = ["embeddings", "classification", "image", "audio", "transcription", "model"];
    const drawn: string[] = [];

    for (const kind of kinds) {
      const screen = await render(<AiEntry spans={[aSpan({ kind })]} index={0} />);
      drawn.push(screen.container.querySelector(".dbb-tl-icon svg")!.innerHTML);
      await screen.unmount();
    }

    expect(new Set(drawn).size).toBe(kinds.length);
  });

  test("an unknown kind keeps the model icon", async () => {
    const unknown = await render(<AiEntry spans={[aSpan({ kind: "video" })]} index={0} />);
    const model = await render(<AiEntry spans={[aSpan({ kind: "model" })]} index={0} />);

    expect(unknown.container.querySelector(".dbb-tl-icon svg")?.innerHTML).toBe(
      model.container.querySelector(".dbb-tl-icon svg")?.innerHTML,
    );
  });

  test("media icons keep the colour of the model", async () => {
    const screen = await render(
      <AiEntry
        spans={[aSpan({ kind: "audio", details: { mime_type: "audio/mpeg" } })]}
        index={0}
      />,
    );

    expect(screen.container.querySelector(".dbb-tl-icon")?.classList.contains("is-model")).toBe(
      true,
    );
  });

  test("shows the details of the call", async () => {
    const spans = [aSpan({ kind: "embeddings", details: { inputs: 12, dimensions: 1536 } })];

    const screen = await render(<AiEntry spans={spans} index={0} />);

    await expect.element(screen.getByText("Dimensions")).toBeVisible();
    await expect.element(screen.getByText("1536")).toBeVisible();
  });
});
