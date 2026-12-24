import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { CopyMarkdownButton } from "~/tabs/annotations/copy-markdown-button.tsx";

function fakeCopier(works = true) {
  const written: string[] = [];
  const copier = async (text: string) => {
    written.push(text);
    return works;
  };
  return { written, copier };
}

describe("the copy as markdown button", () => {
  test("shows its label", async () => {
    const screen = await render(
      <CopyMarkdownButton label="Copy" load={async () => "- note"} copier={fakeCopier().copier} />,
    );

    await expect.element(screen.getByRole("button", { name: "Copy" })).toBeVisible();
  });

  test("copies the markdown it loads", async () => {
    const { written, copier } = fakeCopier();
    const screen = await render(
      <CopyMarkdownButton label="Copy" load={async () => "- note"} copier={copier} />,
    );

    await screen.getByRole("button", { name: "Copy" }).click();

    expect(written).toEqual(["- note"]);
  });

  test("says Copied after the copy worked", async () => {
    const screen = await render(
      <CopyMarkdownButton label="Copy" load={async () => "- note"} copier={fakeCopier().copier} />,
    );

    await screen.getByRole("button", { name: "Copy" }).click();

    await expect.element(screen.getByRole("button", { name: "Copied" })).toBeVisible();
  });

  test("keeps its label when the copy failed", async () => {
    const screen = await render(
      <CopyMarkdownButton
        label="Copy"
        load={async () => "- note"}
        copier={fakeCopier(false).copier}
      />,
    );

    await screen.getByRole("button", { name: "Copy" }).click();

    expect(screen.getByRole("button", { name: "Copy" }).element().textContent).toBe("Copy");
  });

  test("copies nothing when the markdown could not be loaded", async () => {
    const { written, copier } = fakeCopier();
    const screen = await render(
      <CopyMarkdownButton label="Copy" load={async () => null} copier={copier} />,
    );

    await screen.getByRole("button", { name: "Copy" }).click();

    expect(written).toEqual([]);
  });

  test("cannot be clicked when it is disabled", async () => {
    const screen = await render(
      <CopyMarkdownButton
        label="Copy"
        disabled
        load={async () => "x"}
        copier={fakeCopier().copier}
      />,
    );

    await expect.element(screen.getByRole("button", { name: "Copy" })).toBeDisabled();
  });
});
