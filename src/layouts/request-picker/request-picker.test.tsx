import { describe, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-preact";

import { RequestPicker } from "~/layouts/request-picker/request-picker.tsx";
import { fakeApi, json, summary } from "~/testing/history-api.ts";
import { aRecord, barWith } from "~/testing/bar.tsx";

async function show(
  options: { answer?: (url: string) => Response | Promise<Response>; ids?: number[] } = {},
) {
  const { api, calls } = fakeApi(options.answer ?? (() => json([summary(2), summary(1)])));
  const ids = options.ids ?? [1];
  const { wrapper, store } = barWith({ record: aRecord(), api });
  for (const id of ids) {
    store.state.records.set(id, aRecord([], { uri: `/page-${id}` }));
  }
  store.state.order = ids;
  store.state.selected = ids[0];
  const screen = await render(<RequestPicker />, { wrapper });
  const trigger = screen.getByRole("button", { name: /^Request / });
  return { screen, store, calls, trigger };
}

describe("the request picker", () => {
  test("the trigger names the selected request", async () => {
    const { trigger } = await show();

    await expect.element(trigger).toHaveAccessibleName("Request GET /page-1, 200");
  });

  test("shows Loading while no request is selected", async () => {
    const { wrapper } = barWith();
    const screen = await render(<RequestPicker />, { wrapper });

    await expect
      .element(screen.getByRole("button", { name: "Request" }))
      .toHaveTextContent("Loading…");
  });

  test("shows how many requests the bar holds when there are several", async () => {
    const { trigger } = await show({ ids: [1, 2, 3] });

    expect(trigger.element().textContent).toBe("200GET/page-1·12ms3");
  });

  test("shows no count for a single request", async () => {
    const { trigger } = await show();

    expect(trigger.element().textContent).toBe("200GET/page-1·12ms");
  });

  test("the menu is closed at first", async () => {
    const { screen, trigger } = await show();

    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
    await expect.element(screen.getByRole("listbox", { name: "History" })).not.toBeInTheDocument();
  });

  test("a click opens the menu and lists the history", async () => {
    const { screen, trigger } = await show();

    await trigger.click();

    await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
    await expect.element(screen.getByRole("option", { name: /page-2/ })).toBeVisible();
    await expect.element(screen.getByRole("option", { name: /page-1/ })).toBeVisible();
  });

  test("opening puts the focus in the search box", async () => {
    const { screen, trigger } = await show();

    await trigger.click();

    await expect.element(screen.getByRole("combobox", { name: "Search history" })).toHaveFocus();
  });

  test("the arrow down key on the trigger opens the menu", async () => {
    const { screen, trigger } = await show();

    trigger.element().focus();
    await userEvent.keyboard("{ArrowDown}");

    await expect.element(screen.getByRole("listbox", { name: "History" })).toBeVisible();
  });

  test("a second click closes the menu", async () => {
    const { screen, trigger } = await show();
    await trigger.click();

    await trigger.click();

    await expect.element(screen.getByRole("listbox", { name: "History" })).not.toBeInTheDocument();
  });

  test("Escape closes the menu and puts the focus back on the trigger", async () => {
    const { screen, trigger } = await show();
    await trigger.click();

    await userEvent.keyboard("{Escape}");

    await expect.element(screen.getByRole("listbox", { name: "History" })).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
  });

  test("a click outside closes the menu", async () => {
    const { screen, trigger } = await show();
    await trigger.click();

    await expect
      .poll(() => {
        document.body.dispatchEvent(
          new PointerEvent("pointerdown", { bubbles: true, composed: true }),
        );
        return screen.container.querySelector("[role=listbox]");
      })
      .toBeNull();
  });

  test("clicking a row selects that request and closes the menu", async () => {
    const { screen, store, trigger } = await show({ ids: [1, 2] });
    await trigger.click();

    await screen.getByRole("option", { name: /page-2/ }).click();

    expect(store.state.selected).toBe(2);
    await expect.element(screen.getByRole("listbox", { name: "History" })).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
  });

  test("the arrow keys move the active row and Enter selects it", async () => {
    const { screen, store, trigger } = await show({ ids: [1, 2] });
    await trigger.click();

    await userEvent.keyboard("{ArrowDown}{Enter}");

    expect(store.state.selected).toBe(1);
    await expect.element(screen.getByRole("listbox", { name: "History" })).not.toBeInTheDocument();
  });
});
