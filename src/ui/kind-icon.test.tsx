import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { KindIcon } from "~/ui/kind-icon.tsx";

describe("kind icon", () => {
  test("names the kind for screen readers", async () => {
    const screen = await render(<KindIcon kind="tool" name="Tool" />);

    await expect.element(screen.getByText("Tool")).toBeInTheDocument();
  });

  test("shows the name as a tooltip on the icon", async () => {
    const screen = await render(<KindIcon kind="agent" name="Agent" />);

    await expect.element(screen.getByTitle("Agent")).toBeInTheDocument();
  });

  test("draws an icon", async () => {
    const screen = await render(<KindIcon kind="model" name="Model" />);

    expect(screen.container.querySelector("svg")).not.toBeNull();
  });
});
