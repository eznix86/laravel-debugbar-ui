import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aRecord, barWith } from "~/testing/bar.tsx";
import { SessionTab } from "~/tabs/session/session.tsx";

async function show(session: unknown) {
  const record = aRecord([], { session });
  const { wrapper, store } = barWith({ record });
  const screen = await render(<SessionTab record={record} />, { wrapper });
  return { screen, store };
}

describe("the Session tab", () => {
  test("shows the session keys and values", async () => {
    const { screen } = await show({ _token: "abc", user: { name: "Ann" } });

    await expect.element(screen.getByText("_token")).toBeVisible();
    await expect.element(screen.getByText('"abc"')).toBeVisible();
  });

  test("shows the number of keys", async () => {
    const { screen } = await show({ a: 1, b: 2 });

    await expect.element(screen.getByText("{2}")).toBeVisible();
  });

  test("shows text from the session as text, not as HTML", async () => {
    const { screen } = await show({ note: "<img src=x onerror=alert(1)>" });

    await expect.element(screen.getByText('"<img src=x onerror=alert(1)>"')).toBeVisible();
    expect(screen.container.querySelector("img")).toBeNull();
  });

  test("folding the tree is remembered in the store", async () => {
    const { screen, store } = await show({ a: 1 });

    await screen.getByText("session").click();

    expect(store.state.collapsed.has("session")).toBe(true);
  });
});
