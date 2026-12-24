import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { CopySqlButton } from "~/tabs/queries/copy-sql-button.tsx";

function fakeCopier(works = true) {
  const written: string[] = [];
  const copier = async (text: string) => {
    written.push(text);
    return works;
  };
  return { written, copier };
}

describe("the Copy button of a query", () => {
  test("copies the SQL text", async () => {
    const { written, copier } = fakeCopier();
    const screen = await render(<CopySqlButton sql="select 1" copier={copier} />);

    await screen.getByRole("button", { name: "Copy" }).click();

    expect(written).toEqual(["select 1"]);
  });

  test("says Copied after the copy", async () => {
    const screen = await render(<CopySqlButton sql="select 1" copier={fakeCopier().copier} />);

    await screen.getByRole("button", { name: "Copy" }).click();

    await expect.element(screen.getByRole("button", { name: "Copied" })).toBeVisible();
  });

  test("keeps the name Copy when the copy fails", async () => {
    const screen = await render(<CopySqlButton sql="select 1" copier={fakeCopier(false).copier} />);

    await screen.getByRole("button", { name: "Copy" }).click();

    await new Promise((resolve) => setTimeout(resolve, 50));
    await expect.element(screen.getByRole("button", { name: "Copy" })).toBeVisible();
  });
});
