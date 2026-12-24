import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { Settings } from "~/layouts/settings/settings.tsx";
import { barWith } from "~/testing/bar.tsx";

async function show(boot = { editor: "phpstorm" }) {
  const { wrapper, store } = barWith({ boot });
  const screen = await render(<Settings />, { wrapper });
  return { screen, store };
}

describe("the settings screen", () => {
  test("the editor list starts with the app default, named", async () => {
    const { screen } = await show();

    const first = screen.getByRole("option").first();

    await expect.element(first).toHaveTextContent("App default (PhpStorm)");
  });

  test("an unknown app editor shows VS Code as the default", async () => {
    const { screen } = await show({ editor: "nano" });

    await expect
      .element(screen.getByRole("option").first())
      .toHaveTextContent("App default (VS Code)");
  });

  test("choosing an editor saves it", async () => {
    const { screen, store } = await show();

    await screen.getByRole("combobox", { name: "Editor" }).selectOptions("zed");

    expect(store.state.editor).toBe("zed");
  });

  test("choosing the app default clears the editor", async () => {
    const { screen, store } = await show();
    store.state.editor = "zed";
    await screen.getByRole("combobox", { name: "Editor" }).selectOptions("zed");

    await screen.getByRole("combobox", { name: "Editor" }).selectOptions("");

    expect(store.state.editor).toBeNull();
  });

  test("the current position and theme are pressed", async () => {
    const { screen } = await show();

    await expect
      .element(screen.getByRole("button", { name: "bottom dock" }))
      .toHaveAttribute("aria-pressed", "true");
    await expect
      .element(screen.getByRole("button", { name: "system theme" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  test("clicking a position moves the bar", async () => {
    const { screen, store } = await show();

    await screen.getByRole("button", { name: "left dock" }).click();

    expect(store.state.dock).toBe("left");
  });

  test("clicking a theme changes the theme", async () => {
    const { screen, store } = await show();

    await screen.getByRole("button", { name: "dark theme" }).click();

    expect(store.state.theme).toBe("dark");
  });

  test.each([
    ["Hide empty tabs", "hideEmpty", true],
    ["Open in full screen", "fullscreen", true],
    ["Show new requests automatically", "autoShow", false],
    ["Poll for new requests", "poll", true],
  ] as const)("the %s switch changes %s", async (name, key, expected) => {
    const { screen, store } = await show();

    await screen.getByRole("checkbox", { name: new RegExp(name) }).click();

    expect(store.state[key]).toBe(expected);
  });

  test("Show new requests automatically starts on, Poll starts off", async () => {
    const { screen } = await show();

    await expect
      .element(screen.getByRole("checkbox", { name: /Show new requests automatically/ }))
      .toBeChecked();
    await expect
      .element(screen.getByRole("checkbox", { name: /Poll for new requests/ }))
      .not.toBeChecked();
  });

  test("a switch keeps the focus after it is clicked", async () => {
    const { screen } = await show();

    await screen.getByRole("checkbox", { name: /Hide empty tabs/ }).click();

    await expect.element(screen.getByRole("checkbox", { name: /Hide empty tabs/ })).toHaveFocus();
  });

  test("Reset to defaults brings every setting back", async () => {
    const { screen, store } = await show();
    store.state.dock = "right";
    store.state.theme = "dark";
    store.state.poll = true;

    await screen.getByRole("button", { name: "Reset to defaults" }).click();

    expect([store.state.dock, store.state.theme, store.state.poll]).toEqual([
      "bottom",
      "system",
      false,
    ]);
  });

  test("says the settings are saved in this browser only", async () => {
    const { screen } = await show();

    await expect.element(screen.getByText("Saved in this browser only.")).toBeVisible();
  });
});
