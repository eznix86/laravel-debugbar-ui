import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { barWith } from "~/testing/bar.tsx";
import { ConfigTab } from "~/tabs/config/config.tsx";

describe("the Config tab", () => {
  test("shows the config lines, one per line", async () => {
    const { wrapper, store } = barWith();
    store.state.config = { lines: ["App {", '    name: "Example",', "}"] };

    const screen = await render(<ConfigTab />, { wrapper });

    expect(screen.container.querySelector("pre")?.textContent).toBe(
      'App {\n    name: "Example",\n}',
    );
  });

  test("shows nothing when no config was loaded", async () => {
    const { wrapper } = barWith();

    const screen = await render(<ConfigTab />, { wrapper });

    expect(screen.container.querySelector("pre")?.textContent).toBe("");
  });

  test("shows config text as text, not as HTML", async () => {
    const { wrapper, store } = barWith();
    store.state.config = { lines: ["<img src=x>"] };

    const screen = await render(<ConfigTab />, { wrapper });

    expect(screen.container.querySelector("img")).toBeNull();
    expect(screen.container.querySelector("pre")?.textContent).toBe("<img src=x>");
  });
});
