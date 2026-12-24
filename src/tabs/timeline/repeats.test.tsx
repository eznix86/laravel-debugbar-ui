import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { Repeats } from "~/tabs/timeline/repeats.tsx";

describe("the repeated labels", () => {
  test("lists a label with its count, total time and share", async () => {
    const screen = await render(
      <Repeats
        repeats={[{ label: "Cache hit", kind: "cache", count: 3, total: 12 }]}
        total={100}
      />,
    );

    await expect.element(screen.getByText("Cache hit")).toBeVisible();
    await expect.element(screen.getByText("3×, 12ms total, 12%")).toBeVisible();
  });

  test("shows nothing when there is no repeat", async () => {
    const screen = await render(<Repeats repeats={[]} total={100} />);

    await expect.element(screen.getByRole("list")).not.toBeInTheDocument();
  });
});
