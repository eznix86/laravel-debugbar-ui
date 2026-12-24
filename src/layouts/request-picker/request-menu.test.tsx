import { describe, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-preact";

import { RequestMenu } from "~/layouts/request-picker/request-menu.tsx";
import { fakeApi, json, summary } from "~/testing/history-api.ts";
import { aRecord, barWith } from "~/testing/bar.tsx";

async function show(
  options: { answer?: (url: string) => Response | Promise<Response>; ids?: number[] } = {},
) {
  const { api, calls } = fakeApi(options.answer ?? (() => json([summary(2), summary(1)])));
  const ids = options.ids ?? [1];
  const { wrapper, store, bar } = barWith({ record: aRecord(), api });
  for (const id of ids) {
    store.state.records.set(id, aRecord([], { uri: `/page-${id}` }));
  }
  store.state.order = ids;
  store.state.selected = ids[0];
  await bar.history.open();
  const chosen: (number | null)[] = [];
  const closed: boolean[] = [];
  const screen = await render(
    <RequestMenu
      trigger={{ current: null }}
      onClose={(focusTrigger) => void closed.push(focusTrigger)}
      onChoose={(id) => void chosen.push(id)}
    />,
    { wrapper },
  );
  return { screen, store, calls, chosen, closed };
}

describe("the request menu", () => {
  test("lists the history the server sent", async () => {
    const { screen } = await show();

    await expect.element(screen.getByRole("option", { name: /page-2/ })).toBeVisible();
    await expect.element(screen.getByRole("option", { name: /page-1/ })).toBeVisible();
  });

  test("clicking a row chooses that request", async () => {
    const { screen, chosen } = await show();

    await screen.getByRole("option", { name: /page-2/ }).click();

    expect(chosen).toEqual([2]);
  });

  test("Enter chooses the active row", async () => {
    const { chosen } = await show();

    await userEvent.keyboard("{ArrowUp}{Enter}");

    expect(chosen).toEqual([2]);
  });

  test("Escape asks to close and to put the focus back on the trigger", async () => {
    const { closed } = await show();

    await userEvent.keyboard("{Escape}");

    expect(closed).toEqual([true]);
  });

  test("Tab asks to close and leaves the focus alone", async () => {
    const { closed } = await show();

    await userEvent.keyboard("{Tab}");

    expect(closed).toEqual([false]);
  });

  test("the search box points at the active row", async () => {
    const { screen } = await show();

    await userEvent.keyboard("{ArrowDown}");

    await expect
      .element(screen.getByRole("combobox", { name: "Search history" }))
      .toHaveAttribute("aria-activedescendant", "dbb-request-1");
  });

  test("typing in the search box asks the server for matching requests", async () => {
    const { screen, calls } = await show();

    await screen.getByRole("combobox", { name: "Search history" }).fill("shoes");

    await expect
      .poll(() => calls.at(-1)?.url)
      .toBe("/_debugbar/requests?limit=50&offset=0&uri=*shoes*");
  });

  test("choosing a method asks the server for that method", async () => {
    const { screen, calls } = await show();

    await screen.getByRole("combobox", { name: "Method or kind" }).selectOptions("POST");

    await expect
      .poll(() => calls.at(-1)?.url)
      .toBe("/_debugbar/requests?limit=50&offset=0&method=POST");
  });

  test("This page asks for the current path and turns the search box off", async () => {
    const { screen, calls } = await show();

    await screen.getByRole("button", { name: "This page" }).click();

    await expect
      .poll(() => calls.at(-1)?.url)
      .toBe("/_debugbar/requests?limit=50&offset=0&uri=%2Forders");
    await expect.element(screen.getByRole("combobox", { name: "Search history" })).toBeDisabled();
  });

  test("an empty answer says no request matches", async () => {
    const { screen } = await show({ answer: () => json([]) });

    await expect.element(screen.getByText("No requests match.")).toBeVisible();
  });

  test("a forbidden answer says so and offers no Clear button", async () => {
    const { screen } = await show({ answer: () => json({}, 403) });

    await expect
      .element(screen.getByText("History is not available from this address."))
      .toBeVisible();
    await expect.element(screen.getByRole("button", { name: "Clear" })).not.toBeInTheDocument();
  });

  test("a failed answer falls back to the requests the bar holds", async () => {
    const { screen } = await show({ answer: () => json({}, 500), ids: [1, 2] });

    await expect.element(screen.getByRole("option", { name: /page-2/ })).toBeVisible();
    await expect.element(screen.getByRole("option", { name: /page-1/ })).toBeVisible();
  });

  test("a full page offers Load more, which asks for the next page", async () => {
    const page = Array.from({ length: 50 }, (_, index) => summary(100 - index));
    const { screen, calls } = await show({ answer: () => json(page) });

    await screen.getByRole("button", { name: "Load more" }).click();

    await expect.poll(() => calls.at(-1)?.url).toBe("/_debugbar/requests?limit=50&offset=50");
  });

  test("a short page offers no Load more", async () => {
    const { screen } = await show();

    await expect.element(screen.getByRole("button", { name: "Load more" })).not.toBeInTheDocument();
  });

  test("Clear asks to confirm first, then deletes the history", async () => {
    const { screen, calls } = await show();

    await screen.getByRole("button", { name: "Clear" }).click();
    await screen.getByRole("button", { name: "Click to confirm" }).click();

    await expect.poll(() => calls.at(-1)).toEqual({ url: "/_debugbar/requests", method: "DELETE" });
  });

  test("one click on Clear sends nothing", async () => {
    const { screen, calls } = await show();
    const before = calls.length;

    await screen.getByRole("button", { name: "Clear" }).click();

    expect(calls.length).toBe(before);
  });

  test("an address with markup is shown as text", async () => {
    const { screen } = await show({
      answer: () => json([summary(2, { uri: "/<img src=x onerror=alert(1)>" })]),
    });

    expect(screen.container.querySelector("img")).toBeNull();
    await expect.element(screen.getByText("/<img src=x onerror=alert(1)>")).toBeVisible();
  });
});
