import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { Badge } from "~/ui/badge.tsx";

describe("badge", () => {
  test("shows its text", async () => {
    const screen = await render(<Badge>12</Badge>);

    await expect.element(screen.getByText("12")).toBeVisible();
  });

  test("shows its title as a hint", async () => {
    const screen = await render(
      <Badge variant="pill" title="Rendered 3 times">
        ×3
      </Badge>,
    );

    await expect.element(screen.getByTitle("Rendered 3 times")).toHaveTextContent("×3");
  });

  test("shows text as text, not as HTML", async () => {
    const screen = await render(<Badge>{"<img src=x>"}</Badge>);

    await expect.element(screen.getByText("<img src=x>")).toBeVisible();
    expect(screen.container.querySelector("img")).toBeNull();
  });
});
