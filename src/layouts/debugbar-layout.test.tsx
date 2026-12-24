import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aMessage, aRecord, answering, barWith } from "~/testing/bar.tsx";
import { DebugbarLayout } from "~/layouts/debugbar-layout.tsx";
import type { Settings } from "~/store/settings.ts";
import { storageKey } from "~/store/settings.ts";
import { memoryStorage } from "~/testing/bar.tsx";

const record = aRecord([], {
  session: { _token: "abc" },
  messages: [aMessage({ message: "Order saved" })],
});

async function show(saved: Partial<Settings> = {}) {
  const storage = memoryStorage({ [storageKey]: JSON.stringify({ view: "open", ...saved }) });
  const { wrapper, store } = barWith({ record, storage });
  const root = document.createElement("div");
  document.body.append(root);
  const screen = await render(<DebugbarLayout root={root} />, { wrapper });
  return { screen, store };
}

describe("the bar layout", () => {
  test("an open bar lists the tabs of the record", async () => {
    const { screen } = await show();

    await expect.element(screen.getByRole("button", { name: /^session/i })).toBeVisible();
    await expect.element(screen.getByRole("button", { name: /^messages/ })).toBeVisible();
  });

  test("the chosen tab shows its content", async () => {
    const { screen } = await show({ tab: "session" });

    await expect.element(screen.getByText("_token")).toBeVisible();
  });

  test("a click on another tab shows that tab", async () => {
    const { screen } = await show({ tab: "session" });

    await screen.getByRole("button", { name: /^messages/ }).click();

    await expect.element(screen.getByText("Order saved")).toBeVisible();
  });

  test("a click on the open tab collapses the bar", async () => {
    const { screen, store } = await show({ tab: "session" });

    await screen.getByRole("button", { name: /^session/i }).click();

    expect(store.state.view).toBe("collapsed");
  });

  test("the logo button collapses an open bar", async () => {
    const { screen, store } = await show();

    await screen.getByRole("button", { name: "Toggle debugbar" }).click();

    expect(store.state.view).toBe("collapsed");
  });

  test("a minimized bar is one button that shows the bar", async () => {
    const { screen, store } = await show({ view: "minimized" });

    await screen.getByRole("button", { name: "Show debugbar" }).click();

    expect(store.state.view).toBe("open");
  });

  test("a minimized bar shows no tabs", async () => {
    const { screen } = await show({ view: "minimized" });

    await expect.element(screen.getByRole("button", { name: /^session/i })).not.toBeInTheDocument();
  });

  test("a collapsed bar on the side shows its tabs but no content", async () => {
    const { screen } = await show({ view: "collapsed", dock: "left", tab: "session" });

    await expect.element(screen.getByRole("button", { name: /^session/i })).toBeVisible();
    await expect.element(screen.getByText("_token")).not.toBeInTheDocument();
  });

  test("the settings button replaces the tab content with the settings", async () => {
    const { screen, store } = await show({ tab: "session" });

    await screen.getByRole("button", { name: "Settings" }).click();

    expect(store.state.settings).toBe(true);
    await expect.element(screen.getByText("_token")).not.toBeInTheDocument();
  });

  test("opening the Annotations tab loads the annotations again", async () => {
    const { api, calls } = answering(() => new Response("[]"));
    const storage = memoryStorage({
      [storageKey]: JSON.stringify({ view: "open", tab: "session" }),
    });
    const { wrapper } = barWith({ record, storage, api, sent: { annotations: true } });
    const root = document.createElement("div");
    document.body.append(root);
    const screen = await render(<DebugbarLayout root={root} />, { wrapper });

    await screen.getByRole("button", { name: /^annotations/i }).click();

    await expect.poll(() => calls.map((call) => call.url)).toEqual(["/_debugbar/annotations"]);
  });

  test("the other tabs do not load the annotations", async () => {
    const { api, calls } = answering(() => new Response("[]"));
    const storage = memoryStorage({
      [storageKey]: JSON.stringify({ view: "open", tab: "session" }),
    });
    const { wrapper } = barWith({ record, storage, api, sent: { annotations: true } });
    const root = document.createElement("div");
    document.body.append(root);
    const screen = await render(<DebugbarLayout root={root} />, { wrapper });

    await screen.getByRole("button", { name: /^messages/ }).click();

    expect(calls).toEqual([]);
  });

  test("an Inertia visit makes the bar reserve its space again", async () => {
    const { wrapper, store } = barWith({ record });
    store.state.view = "open";
    const root = document.createElement("div");
    root.style.height = "120px";
    document.body.append(root);
    await render(<DebugbarLayout root={root} />, { wrapper });
    document.body.style.paddingBottom = "";

    document.dispatchEvent(new Event("inertia:finish"));

    await expect.poll(() => document.body.style.paddingBottom).toBe("120px");
  });
});
