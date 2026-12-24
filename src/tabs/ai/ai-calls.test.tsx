import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aSpan, aUsage } from "~/testing/ai.ts";
import { AiCalls } from "~/tabs/ai/ai-calls.tsx";

const agent = aSpan({ kind: "agent", name: "Help" });

describe("the calls of an agent", () => {
  test("shows nothing when the agent made no call", async () => {
    const screen = await render(<AiCalls spans={[agent]} index={0} />);

    await expect.element(screen.getByRole("table")).not.toBeInTheDocument();
  });

  test("names the columns", async () => {
    const spans = [agent, aSpan({ parent: 0 })];

    const screen = await render(<AiCalls spans={spans} index={0} />);

    await expect.element(screen.getByRole("columnheader", { name: "Finish" })).toBeVisible();
  });

  test("lists the calls in the order they started", async () => {
    const spans = [
      agent,
      aSpan({ name: "second", parent: 0, start_ms: 20 }),
      aSpan({ name: "first", parent: 0, start_ms: 5 }),
    ];

    const screen = await render(<AiCalls spans={spans} index={0} />);

    const rows = screen.getByRole("row").all();
    expect(rows.map((row) => row.element().textContent)).toEqual([
      expect.stringContaining("Step or tool"),
      expect.stringContaining("first"),
      expect.stringContaining("second"),
    ]);
  });

  test("shows the tokens, the finish reason and the duration of a call", async () => {
    const spans = [
      agent,
      aSpan({
        name: "answer",
        parent: 0,
        duration_ms: 350,
        usage: aUsage(400, 60, 300, 10),
        finish_reason: "stop",
      }),
    ];

    const screen = await render(<AiCalls spans={spans} index={0} />);

    const cells = screen.getByRole("row").nth(1).getByRole("cell").all();
    expect(cells.map((cell) => cell.element().textContent)).toEqual([
      "Modelanswerlocal",
      "400",
      "60",
      "300",
      "10",
      "stop",
      "350ms",
    ]);
  });

  test("leaves a zero token count empty", async () => {
    const spans = [agent, aSpan({ parent: 0, usage: aUsage(5, 3, 0, 0) })];

    const screen = await render(<AiCalls spans={spans} index={0} />);

    const cells = screen.getByRole("row").nth(1).getByRole("cell").all();
    expect(cells.map((cell) => cell.element().textContent).slice(3, 5)).toEqual(["", ""]);
  });

  test("shows the error of a failed call", async () => {
    const spans = [
      agent,
      aSpan({ kind: "tool", name: "send", parent: 0, error: "mailbox unavailable" }),
    ];

    const screen = await render(<AiCalls spans={spans} index={0} />);

    await expect.element(screen.getByText("mailbox unavailable")).toBeVisible();
  });

  test("shows only the calls of the agent it is given", async () => {
    const spans = [
      agent,
      aSpan({ kind: "agent", name: "Other" }),
      aSpan({ name: "mine", parent: 0 }),
      aSpan({ name: "theirs", parent: 1 }),
    ];

    const screen = await render(<AiCalls spans={spans} index={0} />);

    await expect.element(screen.getByText("theirs")).not.toBeInTheDocument();
  });

  test("shows text from a span as text, not as markup", async () => {
    const hostile = '<img src=x onerror="window.pwned = true">';
    const spans = [agent, aSpan({ name: hostile, parent: 0, error: hostile })];

    const screen = await render(<AiCalls spans={spans} index={0} />);

    expect(screen.container.querySelector("img")).toBeNull();
  });
});
