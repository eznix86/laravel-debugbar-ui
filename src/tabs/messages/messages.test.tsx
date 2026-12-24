import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aMessage, aRecord, barWith } from "~/testing/bar.tsx";
import { MessagesTab } from "~/tabs/messages/messages.tsx";

const messages = [
  aMessage({ message: "Order saved", level: "INFO" }),
  aMessage({ message: "Slow query", level: "WARN" }),
  aMessage({ message: "Mail failed", level: "ERROR" }),
];

async function show(list = messages) {
  const record = aRecord([], { messages: list });
  const { wrapper, store } = barWith({ record });
  const screen = await render(<MessagesTab record={record} />, { wrapper });
  return { screen, store };
}

describe("the Messages tab", () => {
  test("says there are no messages when the record has none", async () => {
    const { screen } = await show([]);

    await expect.element(screen.getByText("No messages.")).toBeVisible();
  });

  test("lists every message", async () => {
    const { screen } = await show();

    await expect.element(screen.getByText("Order saved")).toBeVisible();
    await expect.element(screen.getByText("Mail failed")).toBeVisible();
  });

  test("a search keeps only the messages that match", async () => {
    const { screen } = await show();

    await screen.getByRole("searchbox", { name: "Search messages" }).fill("slow");

    await expect.element(screen.getByText("Order saved")).not.toBeInTheDocument();
    await expect.element(screen.getByText("Slow query")).toBeVisible();
  });

  test("a search with no match says so", async () => {
    const { screen } = await show();

    await screen.getByRole("searchbox", { name: "Search messages" }).fill("zzz");

    await expect.element(screen.getByText("No messages match.")).toBeVisible();
  });

  test("the search box keeps what was typed", async () => {
    const { screen } = await show();

    await screen.getByRole("searchbox", { name: "Search messages" }).fill("zzz");

    await expect
      .element(screen.getByRole("searchbox", { name: "Search messages" }))
      .toHaveValue("zzz");
  });

  test("choosing a level keeps only that level", async () => {
    const { screen } = await show();

    await screen.getByRole("combobox", { name: "Level" }).selectOptions("ERROR");

    await expect.element(screen.getByText("Mail failed")).toBeVisible();
    await expect.element(screen.getByText("Order saved")).not.toBeInTheDocument();
  });

  test("offers all levels and the five known ones", async () => {
    const { screen } = await show();

    const options = screen.getByRole("option");

    await expect.element(options.first()).toHaveTextContent("All levels");
    expect(
      screen
        .getByRole("option")
        .elements()
        .map((option) => option.textContent),
    ).toEqual(["All levels", "ERROR", "WARN", "INFO", "DEBUG", "TRACE"]);
  });
});
