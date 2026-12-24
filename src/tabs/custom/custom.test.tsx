import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { barWith } from "~/testing/bar.tsx";
import { CustomTab } from "~/tabs/custom/custom.tsx";

async function show(collector: Parameters<typeof CustomTab>[0]["collector"]) {
  const { wrapper } = barWith();
  return render(<CustomTab collector={collector} />, { wrapper });
}

describe("a custom collector tab", () => {
  test("shows each entry by its position", async () => {
    const screen = await show({ name: "Cart", entries: ["first", "second"] });

    await expect.element(screen.getByText('"second"')).toBeVisible();
    await expect.element(screen.getByText("1", { exact: true })).toBeVisible();
  });

  test("says there are no entries when the collector has none", async () => {
    const screen = await show({ name: "Cart", entries: [] });

    await expect.element(screen.getByText("No entries.")).toBeVisible();
  });

  test("says there are no entries when the collector is gone", async () => {
    const screen = await show(undefined);

    await expect.element(screen.getByText("No entries.")).toBeVisible();
  });

  test("an object entry shows its keys", async () => {
    const screen = await show({ name: "Cart", entries: [{ items: 2 }] });

    await expect.element(screen.getByText("items")).toBeVisible();
    await expect.element(screen.getByText("{1}")).toBeVisible();
  });
});
