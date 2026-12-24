import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { aRecord, barWith } from "~/testing/bar.tsx";
import { InertiaTab } from "~/tabs/inertia/inertia.tsx";

async function show(extra = {}) {
  const record = aRecord([], {
    inertia_props: { title: "Orders", user: { name: "Ada" } },
    ...extra,
  });
  const { wrapper } = barWith({ record, boot: { editor: "vscode", root: "/app" } });
  return render(<InertiaTab record={record} />, { wrapper });
}

describe("the Inertia tab", () => {
  test("shows the props as a tree", async () => {
    const screen = await show();

    await expect.element(screen.getByText('"Orders"')).toBeVisible();
  });

  test("links the page file to the editor", async () => {
    const screen = await show({ inertia_page_file: "/app/resources/js/Pages/Orders.vue" });

    await expect
      .element(screen.getByRole("link", { name: /Orders\.vue/ }))
      .toHaveAttribute("href", "vscode://file/app/resources/js/Pages/Orders.vue:1");
  });

  test("shows no page line when the record has no page file", async () => {
    const screen = await show();

    await expect.element(screen.getByText("Page:")).not.toBeInTheDocument();
  });

  test("props with markup are shown as text", async () => {
    const screen = await show({ inertia_props: { note: "<b>bold</b>" } });

    expect(screen.container.querySelector("b")).toBeNull();
    await expect.element(screen.getByText('"<b>bold</b>"')).toBeVisible();
  });
});
