import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aRecord, aView, barWith } from "~/testing/bar.tsx";
import { ViewsTab } from "~/tabs/views/views.tsx";

async function show(
  entries: Parameters<typeof aRecord>[0],
  options: Parameters<typeof barWith>[0] = {},
) {
  const { wrapper, store } = barWith({ record: aRecord(entries), ...options });
  const screen = await render(<ViewsTab />, { wrapper });
  return { screen, store, wrapper };
}

describe("the Views tab", () => {
  test("says there are no views when the record has none", async () => {
    const { screen } = await show([]);

    await expect.element(screen.getByText("No views")).toBeVisible();
  });

  test("shows a row with the view name", async () => {
    const { screen } = await show([aView("orders.index")]);

    await expect.element(screen.getByText("orders.index")).toBeVisible();
  });

  test("a view rendered three times shows ×3", async () => {
    const { screen } = await show([aView("card"), aView("card"), aView("card")]);

    await expect.element(screen.getByText("×3")).toBeVisible();
  });

  test("a view rendered once shows no count", async () => {
    const { screen } = await show([aView("card")]);

    await expect.element(screen.getByText("×1")).not.toBeInTheDocument();
  });

  test.each([
    ["1", "1 param"],
    ["2", "2 params"],
  ])("%s param reads %s", async (params, text) => {
    const { screen } = await show([aView("card", { params })]);

    await expect.element(screen.getByText(text)).toBeVisible();
  });

  test("shows the time of a view that was measured", async () => {
    const { screen } = await show([aView("card", { duration_ms: 1.5 })]);

    await expect.element(screen.getByRole("cell").last()).toHaveTextContent("1.50ms");
  });

  test("a view without a duration shows no time text", async () => {
    const { screen } = await show([aView("card", { duration_ms: null })]);

    await expect.element(screen.getByRole("cell").last()).toBeEmptyDOMElement();
  });

  test("the file of an app view links to the editor", async () => {
    const { screen } = await show([aView("card", { file: "/app/views/card.html" })]);

    const link = screen.getByRole("link", { name: "/app/views/card.html" });

    await expect.element(link).toHaveAttribute("href", "vscode://file/app/views/card.html:1");
  });

  test("the editor chosen in the settings changes the link", async () => {
    const { screen, store } = await show([aView("card", { file: "/app/views/card.html" })]);

    store.setEditor("zed");

    await expect
      .element(screen.getByRole("link", { name: "/app/views/card.html" }))
      .toHaveAttribute("href", "zed://file/app/views/card.html:1");
  });
});

describe("the data of a view", () => {
  const data = { orders: [{ number: "A-1001", total: "$5" }] };

  test("shows the first level of the tree open", async () => {
    const { screen } = await show([aView("card", { value: data })]);

    await expect.element(screen.getByText("orders")).toBeVisible();
  });

  test("shows a nested level closed", async () => {
    const { screen } = await show([aView("card", { value: data })]);

    await expect.element(screen.getByText('"A-1001"')).not.toBeVisible();
  });

  test("opens a nested level when it is clicked", async () => {
    const { screen } = await show([aView("card", { value: data })]);

    await screen.getByText("orders").click();

    await expect.element(screen.getByText("{2}", { exact: true })).toBeVisible();
  });

  test("keeps a branch closed after the tab is shown again", async () => {
    const { screen, wrapper } = await show([aView("card", { value: data })]);
    await screen.getByText("data").click();
    await screen.unmount();

    const again = await render(<ViewsTab />, { wrapper });

    await expect.element(again.getByText("orders")).not.toBeVisible();
  });
});

describe("text from a record", () => {
  const hostile = '<img src=x onerror="window.pwned = true">';

  test("a hostile view name is shown as text", async () => {
    const { screen } = await show([aView(hostile)]);

    await expect.element(screen.getByText(hostile)).toBeVisible();
  });

  test("a hostile view name makes no element", async () => {
    const { screen } = await show([aView(hostile)]);

    await expect.element(screen.getByText(hostile)).toBeVisible();
    await expect.element(screen.getByRole("img")).not.toBeInTheDocument();
  });

  test("hostile data is shown as text", async () => {
    const { screen } = await show([aView("card", { value: { note: hostile } })]);

    await expect.element(screen.getByText(`"${hostile}"`)).toBeVisible();
  });
});
