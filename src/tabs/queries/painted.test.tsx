import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { Painted } from "~/tabs/queries/painted.tsx";

describe("painted pieces", () => {
  test("keeps the text of every piece in order", async () => {
    const screen = await render(
      <Painted
        pieces={[
          ["keyword", "select"],
          ["", " 1 "],
          ["comment", "-- x"],
        ]}
      />,
    );

    expect(screen.container.textContent).toBe("select 1 -- x");
  });

  test("gives each coloured piece its own element and leaves plain text bare", async () => {
    const screen = await render(
      <Painted
        pieces={[
          ["keyword", "select"],
          ["", " 1 "],
          ["comment", "-- x"],
        ]}
      />,
    );

    const colored = [...screen.container.querySelectorAll("span")].map((span) => span.textContent);

    expect(colored).toEqual(["select", "-- x"]);
  });

  test("shows text with markup as text", async () => {
    const screen = await render(<Painted pieces={[["string", "<img src=x>"]]} />);

    expect(screen.container.querySelectorAll("img")).toHaveLength(0);
  });
});
