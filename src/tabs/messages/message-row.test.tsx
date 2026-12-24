import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aMessage, barWith } from "~/testing/bar.tsx";
import { MessageRow } from "~/tabs/messages/message-row.tsx";

async function show(message = aMessage(), rowKey = "1:0") {
  const { wrapper, store } = barWith({ boot: { editor: "vscode", root: "/app" } });
  const screen = await render(
    <table>
      <tbody>
        <MessageRow message={message} rowKey={rowKey} />
      </tbody>
    </table>,
    { wrapper },
  );
  return { screen, store };
}

const long = aMessage({ message: "word ".repeat(60) });

describe("a message row", () => {
  test("shows the time, the level and the text", async () => {
    const { screen } = await show(aMessage({ at_ms: 2, level: "WARN", message: "Slow query" }));

    await expect.element(screen.getByText("2.00ms")).toBeVisible();
    await expect.element(screen.getByText("WARN")).toBeVisible();
    await expect.element(screen.getByText("Slow query")).toBeVisible();
  });

  test("shows the target and the fields after the text", async () => {
    const { screen } = await show(aMessage({ target: "db", fields: [["table", "users"]] }));

    await expect.element(screen.getByText("db · table=users")).toBeVisible();
  });

  test("shows a source location as a link", async () => {
    const { screen } = await show(aMessage({ location: "/app/src/orders.rs:57" }));

    await expect.element(screen.getByRole("link", { name: /orders\.rs:57/ })).toBeVisible();
  });

  test("a short message has no Show more button", async () => {
    const { screen } = await show();

    await expect.element(screen.getByRole("button", { name: "Show more" })).not.toBeInTheDocument();
  });

  test("a long message starts folded with Show more", async () => {
    const { screen } = await show(long);

    const button = screen.getByRole("button", { name: "Show more" });

    await expect.element(button).toHaveAttribute("aria-expanded", "false");
  });

  test("Show more opens the message and reads Show less", async () => {
    const { screen } = await show(long);

    await screen.getByRole("button", { name: "Show more" }).click();

    await expect
      .element(screen.getByRole("button", { name: "Show less" }))
      .toHaveAttribute("aria-expanded", "true");
  });

  test("a message with a line break counts as long", async () => {
    const { screen } = await show(aMessage({ message: "one\ntwo" }));

    await expect.element(screen.getByRole("button", { name: "Show more" })).toBeVisible();
  });

  test("a value is shown as a tree with its keys and values", async () => {
    const { screen } = await show(aMessage({ target: "dump", value: { id: 7 } }));

    await expect.element(screen.getByText("7")).toBeVisible();
  });

  test("text from the message is shown as text, not as HTML", async () => {
    const { screen } = await show(aMessage({ message: "<img src=x onerror=alert(1)>" }));

    await expect.element(screen.getByText("<img src=x onerror=alert(1)>")).toBeVisible();
    expect(screen.container.querySelector("img")).toBeNull();
  });
});
