import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { barWith } from "~/testing/bar.tsx";
import { CodeSnippet } from "~/tabs/exceptions/code-snippet.tsx";

const code = {
  file: "src/checkout.rs",
  line: 41,
  start_line: 39,
  lines: ["alpha();", "beta();", "gamma(<b>);"],
};

async function show(open = true, sample = code) {
  const { wrapper } = barWith();
  return render(<CodeSnippet code={sample} open={open} />, { wrapper });
}

describe("a code snippet", () => {
  test("shows each line with its number", async () => {
    const screen = await show();

    await expect.element(screen.getByText(/^39/)).toBeVisible();
    await expect.element(screen.getByText(/alpha\(\);/)).toBeVisible();
    await expect.element(screen.getByText(/^41/)).toBeVisible();
  });

  test("marks the failing line as the current location", async () => {
    const screen = await show();

    const marked = screen.container.querySelectorAll("[aria-current='location']");

    expect(marked.length).toBe(1);
    expect(marked[0].textContent).toContain("gamma(");
  });

  test("starts open when it is told to", async () => {
    const screen = await show(true);

    await expect.element(screen.getByText(/alpha\(\);/)).toBeVisible();
  });

  test("starts closed when it is told to", async () => {
    const screen = await show(false);

    await expect.element(screen.getByText(/alpha\(\);/)).not.toBeVisible();
  });

  test("opens when the summary is clicked", async () => {
    const screen = await show(false);

    await screen.getByText("Code").click();

    await expect.element(screen.getByText(/alpha\(\);/)).toBeVisible();
  });

  test("code with markup is shown as text", async () => {
    const screen = await show();

    expect(screen.container.querySelector("pre b")).toBeNull();
    await expect.element(screen.getByText(/gamma\(<b>\);/)).toBeVisible();
  });

  test("pads the numbers to the same width", async () => {
    const screen = await show(true, { ...code, line: 9, start_line: 9, lines: ["a", "b"] });

    const numbers = [...screen.container.querySelectorAll(".dbb-code-number")].map(
      (node) => node.textContent,
    );

    expect(numbers).toEqual([" 9", "10"]);
  });
});
