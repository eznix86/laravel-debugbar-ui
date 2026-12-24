import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, open, type Opened } from "~tests/browser/open.ts";

afterEach(closeAll);

async function openSnippet(language: string) {
  const opened = await open({ record: "failed", language });
  await opened.bar.getByRole("button", { name: /^Exceptions/ }).click();
  await expect.poll(() => opened.root.querySelector("details.dbb-code pre")).not.toBeNull();
  return opened;
}

function colorOf(opened: Opened, text: string) {
  const code = opened.root.querySelector("details.dbb-code pre") as Element;
  const painted = [...code.querySelectorAll("span")].find((span) => span.textContent === text);
  return opened.window.getComputedStyle(painted ?? code).color;
}

describe("code colors follow the language", () => {
  test("Rust colors the keyword let", async () => {
    const opened = await openSnippet("rust");

    const color = colorOf(opened, "let");

    expect(color).not.toBe(colorOf(opened, "no such text"));
  });

  test.each(["go", "none"])("%s leaves let as plain text", async (language) => {
    const opened = await openSnippet(language);

    const color = colorOf(opened, "let");

    expect(color).toBe(colorOf(opened, "no such text"));
  });

  test.each(["rust", "go", "none"])("%s colors a // comment", async (language) => {
    const opened = await openSnippet(language);

    const color = colorOf(opened, "// retry once");

    expect(color).not.toBe(colorOf(opened, "no such text"));
  });
});
