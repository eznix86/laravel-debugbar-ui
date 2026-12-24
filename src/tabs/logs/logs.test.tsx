import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { createApi } from "~/api.ts";
import { barWith } from "~/testing/bar.tsx";
import { LogsTab } from "~/tabs/logs/logs.tsx";

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });

const logs = {
  file: "/app/storage/logs/app.log",
  lines: ["local.INFO: started", "local.ERROR: failed", "local.WARNING: slow"],
};

describe("the Logs tab", () => {
  test("says Loading while the logs are not there", async () => {
    const { wrapper } = barWith();

    const screen = await render(<LogsTab />, { wrapper });

    await expect.element(screen.getByText("Loading…")).toBeVisible();
  });

  test("names the file and the number of lines", async () => {
    const { wrapper, store } = barWith();
    store.state.logs = logs;

    const screen = await render(<LogsTab />, { wrapper });

    await expect
      .element(screen.getByText("/app/storage/logs/app.log · last 3 lines"))
      .toBeVisible();
  });

  test("shows each log line", async () => {
    const { wrapper, store } = barWith();
    store.state.logs = logs;

    const screen = await render(<LogsTab />, { wrapper });

    await expect.element(screen.getByText("local.ERROR: failed")).toBeVisible();
  });

  test("marks an error line and a warning line", async () => {
    const { wrapper, store } = barWith();
    store.state.logs = logs;

    const screen = await render(<LogsTab />, { wrapper });

    await expect.element(screen.getByText("local.ERROR: failed")).toHaveClass("is-error");
    await expect.element(screen.getByText("local.WARNING: slow")).toHaveClass("is-warning");
  });

  test("Refresh loads the logs again", async () => {
    const api = createApi(
      async () => json({ file: "app.log", lines: ["local.INFO: new line"] }),
      "/_debugbar",
    );
    const { wrapper, store } = barWith({ api });
    store.state.logs = logs;
    const screen = await render(<LogsTab />, { wrapper });

    await screen.getByRole("button", { name: "Refresh" }).click();

    await expect.element(screen.getByText("local.INFO: new line")).toBeVisible();
  });

  test("shows log text as text, not as HTML", async () => {
    const { wrapper, store } = barWith();
    store.state.logs = { file: "app.log", lines: ["<img src=x>"] };

    const screen = await render(<LogsTab />, { wrapper });

    expect(screen.container.querySelector("img")).toBeNull();
  });
});
