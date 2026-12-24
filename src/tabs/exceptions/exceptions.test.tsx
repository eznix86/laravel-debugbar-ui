import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aRecord, anEntry, barWith } from "~/testing/bar.tsx";
import { ExceptionsTab } from "~/tabs/exceptions/exceptions.tsx";

const failure = (message: string, extra = {}) =>
  anEntry("exceptions", message, {
    fields: [
      ["type", "GatewayTimeout"],
      ["location", "/app/src/checkout.rs:42"],
    ],
    ...extra,
  });

async function show(entries = [failure("the gateway timed out")]) {
  const record = aRecord(entries);
  const { wrapper } = barWith({ record, boot: { editor: "vscode", root: "/app" } });
  return render(<ExceptionsTab record={record} />, { wrapper });
}

describe("the Exceptions tab", () => {
  test("shows the type, the message and the place", async () => {
    const screen = await show();

    await expect.element(screen.getByText("GatewayTimeout")).toBeVisible();
    await expect.element(screen.getByText("the gateway timed out")).toBeVisible();
    await expect.element(screen.getByRole("link", { name: /checkout\.rs:42/ })).toBeVisible();
  });

  test("the same exception twice shows one block with a count", async () => {
    const screen = await show([failure("boom"), failure("boom")]);

    await expect.element(screen.getByText("×2")).toHaveAttribute("title", "Occurrences");
    await expect.element(screen.getByText("boom")).toBeVisible();
  });

  test("lists the causes in order", async () => {
    const screen = await show([
      failure("boom", {
        fields: [["causes", '["connection reset","read timeout"]']],
      }),
    ]);

    const items = screen
      .getByRole("listitem")
      .elements()
      .map((item) => item.textContent);

    expect(items).toEqual(["connection reset", "read timeout"]);
  });

  test("a stack trace opens to show each frame", async () => {
    const screen = await show([
      failure("boom", { trace: [{ function: "app::run", location: "/app/src/run.rs:7" }] }),
    ]);

    await screen.getByText("Stack trace (1)").click();

    await expect.element(screen.getByText("app::run")).toBeVisible();
    await expect.element(screen.getByRole("link", { name: /run\.rs:7/ })).toBeVisible();
  });

  test("the code of a single exception starts open", async () => {
    const code = { file: "a.rs", line: 2, start_line: 1, lines: ["alpha();", "beta();"] };
    const screen = await show([failure("boom", { code })]);

    await expect.element(screen.getByText(/beta\(\);/)).toBeVisible();
  });

  test("the code starts closed when there are several exceptions", async () => {
    const code = { file: "a.rs", line: 2, start_line: 1, lines: ["alpha();", "beta();"] };
    const screen = await show([failure("boom", { code }), failure("other")]);

    await expect.element(screen.getByText(/beta\(\);/)).not.toBeVisible();
  });

  test("a message with markup is shown as text", async () => {
    const screen = await show([failure("<img src=x onerror=alert(1)>")]);

    expect(screen.container.querySelector("img")).toBeNull();
    await expect.element(screen.getByText("<img src=x onerror=alert(1)>")).toBeVisible();
  });
});
