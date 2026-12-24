import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { CallStack } from "~/tabs/queries/call-stack.tsx";
import { barWith } from "~/testing/bar.tsx";

const frames = ["src/a.rs:1", "src/b.rs:2", "src/c.rs:3"];

async function show() {
  const { wrapper } = barWith({ boot: { editor: "vscode", root: "/app" } });
  return render(<CallStack frames={frames} />, { wrapper });
}

const isOpen = (screen: Awaited<ReturnType<typeof show>>) =>
  screen.container.querySelector("details")?.open;

describe("the call stack", () => {
  test("is named by the number of frames", async () => {
    const screen = await show();

    await expect.element(screen.getByText("Call stack (3)")).toBeVisible();
  });

  test("starts closed", async () => {
    const screen = await show();

    expect(isOpen(screen)).toBe(false);
  });

  test("lists every frame once it is opened", async () => {
    const screen = await show();

    await screen.getByText("Call stack (3)").click();

    await expect.element(screen.getByRole("link", { name: /a\.rs:1/ })).toBeVisible();
    await expect.element(screen.getByRole("link", { name: /b\.rs:2/ })).toBeVisible();
    await expect.element(screen.getByRole("link", { name: /c\.rs:3/ })).toBeVisible();
  });

  test("closes again at the second click", async () => {
    const screen = await show();
    await screen.getByText("Call stack (3)").click();

    await screen.getByText("Call stack (3)").click();

    expect(isOpen(screen)).toBe(false);
  });
});
