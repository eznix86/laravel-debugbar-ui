import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { barWith } from "~/testing/bar.tsx";
import { AnnotateButton, Controls, MinimizeButton } from "~/layouts/controls.tsx";

const controls = (props: Partial<Parameters<typeof Controls>[0]> = {}) => (
  <Controls open settings={false} dock="bottom" fullscreen={false} {...props} />
);

describe("the controls", () => {
  test("Minimize sets the view to minimized", async () => {
    const { wrapper, store } = barWith();
    const screen = await render(<MinimizeButton />, { wrapper });

    await screen.getByRole("button", { name: "Minimize debugbar" }).click();

    expect(store.state.view).toBe("minimized");
  });

  test("Settings opens the settings screen", async () => {
    const { wrapper, store } = barWith();
    const screen = await render(controls(), { wrapper });

    await screen.getByRole("button", { name: "Settings" }).click();

    expect(store.state.settings).toBe(true);
  });

  test("Settings is pressed while the settings screen is open", async () => {
    const { wrapper } = barWith();
    const screen = await render(controls({ settings: true }), { wrapper });

    await expect
      .element(screen.getByRole("button", { name: "Settings" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  test("Settings is not pressed when the bar is collapsed", async () => {
    const { wrapper } = barWith();
    const screen = await render(controls({ open: false, settings: true }), { wrapper });

    await expect
      .element(screen.getByRole("button", { name: "Settings" }))
      .toHaveAttribute("aria-pressed", "false");
  });

  test("Full screen turns full screen on", async () => {
    const { wrapper, store } = barWith();
    const screen = await render(controls(), { wrapper });

    await screen.getByRole("button", { name: "Full screen" }).click();

    expect(store.state.fullscreen).toBe(true);
  });

  test("in full screen the button reads Exit full screen and is pressed", async () => {
    const { wrapper } = barWith();
    const screen = await render(controls({ fullscreen: true }), { wrapper });

    await expect
      .element(screen.getByRole("button", { name: "Exit full screen" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  test("an open bar offers Collapse, and it collapses", async () => {
    const { wrapper, store } = barWith();
    const screen = await render(controls(), { wrapper });

    await screen.getByRole("button", { name: "Collapse debugbar" }).click();

    expect(store.state.view).toBe("collapsed");
  });

  test("a collapsed bar offers Expand, and it opens", async () => {
    const { wrapper, store } = barWith();
    const screen = await render(controls({ open: false }), { wrapper });

    await screen.getByRole("button", { name: "Expand debugbar" }).click();

    expect(store.state.view).toBe("open");
  });

  test("there is no Annotate button when annotations are off", async () => {
    const { wrapper } = barWith();
    const screen = await render(<AnnotateButton />, { wrapper });

    await expect.element(screen.getByRole("button", { name: "Annotate" })).not.toBeInTheDocument();
  });

  test("there is an Annotate button when annotations are on", async () => {
    const { wrapper } = barWith({ sent: { annotations: true } });
    const screen = await render(<AnnotateButton />, { wrapper });

    await expect
      .element(screen.getByRole("button", { name: "Annotate" }))
      .toHaveAttribute("aria-pressed", "false");
  });

  test("Annotate is pressed while an element is being picked", async () => {
    const { wrapper, store } = barWith({ sent: { annotations: true } });
    store.state.picking = true;

    const screen = await render(<AnnotateButton />, { wrapper });

    await expect
      .element(screen.getByRole("button", { name: "Annotate" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  test("a click on Annotate starts picking", async () => {
    const { wrapper, store } = barWith({ sent: { annotations: true } });
    const screen = await render(<AnnotateButton />, { wrapper });

    await screen.getByRole("button", { name: "Annotate" }).click();

    expect(store.state.picking).toBe(true);
  });

  test("a second click on Annotate stops picking", async () => {
    const { wrapper, store } = barWith({ sent: { annotations: true } });
    const screen = await render(<AnnotateButton />, { wrapper });
    await screen.getByRole("button", { name: "Annotate" }).click();

    await screen.getByRole("button", { name: "Annotate" }).click();

    expect(store.state.picking).toBe(false);
  });
});
