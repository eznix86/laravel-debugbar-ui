import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { barWith } from "~/testing/bar.tsx";
import { DataTree } from "~/tabs/data-tree.tsx";

async function show(value: unknown, path = "data") {
  const { wrapper, store } = barWith();
  const screen = await render(<DataTree value={value} name="data" path={path} />, { wrapper });
  return { screen, store };
}

describe("a data tree", () => {
  test("a string leaf shows its key and the value in quotes", async () => {
    const { screen } = await show("abc");

    await expect.element(screen.getByText('"abc"')).toBeVisible();
    await expect.element(screen.getByText("data")).toBeVisible();
  });

  test.each([
    [42, "42"],
    [true, "true"],
    [null, "null"],
  ])("the leaf %j reads %s", async (value, text) => {
    const { screen } = await show(value);

    await expect.element(screen.getByText(text)).toBeVisible();
  });

  test("an object shows the number of keys", async () => {
    const { screen } = await show({ a: 1, b: 2 });

    await expect.element(screen.getByText("{2}")).toBeVisible();
  });

  test("an array shows its length and its items by index", async () => {
    const { screen } = await show(["x", "y", "z"]);

    await expect.element(screen.getByText("[3]")).toBeVisible();
    await expect.element(screen.getByText("2")).toBeVisible();
  });

  test("an empty object and an empty array show their brackets", async () => {
    const { screen } = await show({ a: {}, b: [] });

    await expect.element(screen.getByText("{}")).toBeVisible();
    await expect.element(screen.getByText("[]")).toBeVisible();
  });

  test("a top level node starts open", async () => {
    const { screen } = await show({ a: "inside" });

    await expect.element(screen.getByText('"inside"')).toBeVisible();
  });

  test("a nested node starts folded", async () => {
    const { screen } = await show({ a: { b: "deep" } });

    await expect.element(screen.getByText('"deep"')).not.toBeVisible();
  });

  test("opening a nested node shows what is inside", async () => {
    const { screen } = await show({ a: { b: "deep" } });

    await screen.getByText("{1}").nth(1).click();

    await expect.element(screen.getByText('"deep"')).toBeVisible();
  });

  test("opening a nested node is remembered in the store", async () => {
    const { screen, store } = await show({ a: { b: "deep" } });

    await screen.getByText("{1}").nth(1).click();

    expect(store.state.expanded.has("data.a")).toBe(true);
  });

  test("folding a top level node is remembered in the store", async () => {
    const { screen, store } = await show({ a: 1 });

    await screen.getByText("data").click();

    expect(store.state.collapsed.has("data")).toBe(true);
  });

  test("text from the data is shown as text, not as HTML", async () => {
    const { screen } = await show({ note: "<img src=x onerror=alert(1)>" });

    expect(screen.container.querySelector("img")).toBeNull();
    await expect.element(screen.getByText('"<img src=x onerror=alert(1)>"')).toBeVisible();
  });
});
