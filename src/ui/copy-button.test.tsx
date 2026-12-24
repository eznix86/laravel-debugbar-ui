import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { CopyButton } from "~/ui/copy-button.tsx";

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

function fakeCopier(works = true) {
  const written: string[] = [];
  const copier = async (text: string) => {
    written.push(text);
    return works;
  };
  return { written, copier };
}

describe("copy button", () => {
  test("is a button named Copy", async () => {
    const screen = await render(<CopyButton text="abc" copier={fakeCopier().copier} />);

    await expect.element(screen.getByRole("button", { name: "Copy" })).toBeVisible();
  });

  test("copies its text when clicked", async () => {
    const { written, copier } = fakeCopier();
    const screen = await render(<CopyButton text="#42" copier={copier} />);

    await screen.getByRole("button", { name: "Copy" }).click();

    expect(written).toEqual(["#42"]);
  });

  test("marks itself as copied after the copy", async () => {
    const screen = await render(<CopyButton text="abc" copier={fakeCopier().copier} />);

    await screen.getByRole("button", { name: "Copy" }).click();

    await expect
      .element(screen.getByRole("button", { name: "Copy" }))
      .toHaveAttribute("data-copied", "true");
  });

  test("does not say copied when the copy fails", async () => {
    const screen = await render(<CopyButton text="abc" copier={fakeCopier(false).copier} />);

    await screen.getByRole("button", { name: "Copy" }).click();
    await settle();

    expect(screen.getByRole("button", { name: "Copy" }).element().hasAttribute("data-copied")).toBe(
      false,
    );
  });

  test("shows the label it is given", async () => {
    const screen = await render(
      <CopyButton text="abc" copier={fakeCopier().copier}>
        Copy path
      </CopyButton>,
    );

    await expect.element(screen.getByRole("button", { name: "Copy path" })).toBeVisible();
  });
});
