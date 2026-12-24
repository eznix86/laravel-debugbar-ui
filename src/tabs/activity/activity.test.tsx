import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aRecord, anEntry, barWith } from "~/testing/bar.tsx";
import { ActivityTab } from "~/tabs/activity/activity.tsx";

async function show(kind: string, entries: ReturnType<typeof anEntry>[]) {
  const record = aRecord(entries);
  const { wrapper } = barWith({ record });
  return render(<ActivityTab record={record} kind={kind} />, { wrapper });
}

describe("an activity tab", () => {
  test("shows only the entries of its kind", async () => {
    const screen = await show("mail", [
      anEntry("mail", "Mail sent"),
      anEntry("cache", "cache hit"),
    ]);

    await expect.element(screen.getByText("Mail sent")).toBeVisible();
    await expect.element(screen.getByText("cache hit")).not.toBeInTheDocument();
  });

  test("shows the time and the duration of an entry", async () => {
    const screen = await show("http", [anEntry("http", "GET /api", { at_ms: 3, duration_ms: 12 })]);

    const cells = screen.getByRole("cell");

    await expect.element(cells.nth(0)).toHaveTextContent("3.00ms");
    await expect.element(cells.nth(3)).toHaveTextContent("12ms");
  });

  test("an entry without a duration shows none", async () => {
    const screen = await show("http", [anEntry("http", "GET /api", { duration_ms: null })]);

    await expect.element(screen.getByRole("cell").nth(3)).toBeEmptyDOMElement();
  });

  test("shows the fields under the message", async () => {
    const screen = await show("mail", [
      anEntry("mail", "Mail sent", {
        fields: [
          ["mailer", "smtp"],
          ["to", "a@example.com"],
        ],
      }),
    ]);

    await expect.element(screen.getByText("mailer=smtp · to=a@example.com")).toBeVisible();
  });

  test("a cache hit with a key has a Forget button", async () => {
    const screen = await show("cache", [
      anEntry("cache", "cache hit", { fields: [["key", "user:1"]] }),
    ]);

    await expect.element(screen.getByRole("button", { name: "Forget" })).toBeVisible();
  });

  test("a cache miss has no Forget button", async () => {
    const screen = await show("cache", [
      anEntry("cache", "cache miss", { fields: [["key", "user:1"]] }),
    ]);

    await expect.element(screen.getByRole("button", { name: "Forget" })).not.toBeInTheDocument();
  });

  test("a mail entry has no Forget button", async () => {
    const screen = await show("mail", [anEntry("mail", "Mail sent")]);

    await expect.element(screen.getByRole("button", { name: "Forget" })).not.toBeInTheDocument();
  });

  test("text from an entry is shown as text, not as HTML", async () => {
    const screen = await show("mail", [anEntry("mail", "<img src=x onerror=alert(1)>")]);

    expect(screen.container.querySelector("img")).toBeNull();
  });
});
