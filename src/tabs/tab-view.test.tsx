import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aSpan } from "~/testing/ai.ts";
import { aMessage, aRecord, anAnnotation, anEntry, barWith } from "~/testing/bar.tsx";
import { TabView } from "~/tabs/tab-view.tsx";

const record = aRecord([anEntry("mail", "Mail sent")], {
  session: { _token: "abc" },
  messages: [aMessage({ message: "Order saved" })],
});

describe("the tab view", () => {
  test.each([
    ["session", "_token"],
    ["messages", "Order saved"],
    ["mail", "Mail sent"],
  ])("the %s tab shows %s", async (tab, text) => {
    const { wrapper } = barWith({ record });

    const screen = await render(<TabView tab={tab} />, { wrapper });

    await expect.element(screen.getByText(text)).toBeVisible();
  });

  test("the logs tab shows the logs from the store", async () => {
    const { wrapper, store } = barWith({ record });
    store.state.logs = { file: "app.log", lines: ["local.INFO: started"] };

    const screen = await render(<TabView tab="logs" />, { wrapper });

    await expect.element(screen.getByText("local.INFO: started")).toBeVisible();
  });

  test.each([["session"], ["messages"], ["mail"]])(
    "the %s tab says Loading while the request is loading",
    async (tab) => {
      const { wrapper } = barWith();

      const screen = await render(<TabView tab={tab} />, { wrapper });

      await expect.element(screen.getByText("Loading…")).toBeVisible();
    },
  );

  test("a request that is no longer stored says so", async () => {
    const { wrapper, store } = barWith();
    store.state.selected = 1;
    store.state.records.set(1, { missing: 404 });

    const screen = await render(<TabView tab="messages" />, { wrapper });

    await expect.element(screen.getByText("This request is no longer stored.")).toBeVisible();
  });

  test("the annotations tab shows the annotations from the store", async () => {
    const { wrapper, store } = barWith({ record });
    store.state.annotations = [anAnnotation({ note: "The title is too small" })];

    const screen = await render(<TabView tab="annotations" />, { wrapper });

    await expect.element(screen.getByText("The title is too small")).toBeVisible();
  });

  test("the annotations tab shows even while the request is loading", async () => {
    const { wrapper } = barWith();

    const screen = await render(<TabView tab="annotations" />, { wrapper });

    await expect.element(screen.getByText(/^No annotations yet/)).toBeVisible();
  });

  test("the AI tab shows the summary of the run", async () => {
    const { wrapper } = barWith({
      record: aRecord([], { ai: [aSpan({ kind: "agent", name: "HelpAgent" })] }),
    });

    const screen = await render(<TabView tab="ai" />, { wrapper });

    await expect.element(screen.getByText("10ms", { exact: true }).first()).toBeVisible();
    await expect.element(screen.getByText("HelpAgent")).toBeVisible();
  });

  test("the AI tab says Loading while the request is loading", async () => {
    const { wrapper } = barWith();

    const screen = await render(<TabView tab="ai" />, { wrapper });

    await expect.element(screen.getByText("Loading…")).toBeVisible();
  });
});
