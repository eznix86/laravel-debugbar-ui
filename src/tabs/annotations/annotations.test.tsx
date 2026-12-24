import { describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { AnnotationsTab } from "~/tabs/annotations/annotations.tsx";
import { anAnnotation, answering, barWith } from "~/testing/bar.tsx";
import type { Annotation } from "~/types/annotation.ts";

async function show(items: Annotation[] = [], markdown = "- a note") {
  const { api, calls } = answering((url) =>
    url.includes("format=markdown") ? new Response(markdown) : new Response("[]"),
  );
  const { wrapper, store } = barWith({ api });
  store.state.annotations = items;
  const written: string[] = [];
  const copier = async (text: string) => {
    written.push(text);
    return true;
  };
  const screen = await render(<AnnotationsTab copier={copier} />, { wrapper });
  return { screen, store, calls, written };
}

const pending = (id: number, note = `note ${id}`) =>
  anAnnotation({ id, note, selector: "#gone", element: { tag: "div", text: "x" } });

describe("the Annotations tab", () => {
  test("tells how to add the first annotation when there is none", async () => {
    const { screen } = await show([]);

    await expect
      .element(
        screen.getByText("No annotations yet. Press Annotate, then click an element on the page."),
      )
      .toBeVisible();
  });

  test("counts the pending annotations", async () => {
    const { screen } = await show([pending(1), pending(2)]);

    await expect.element(screen.getByText("2 pending")).toBeVisible();
  });

  test("counts the resolved annotations too", async () => {
    const { screen } = await show([pending(1), anAnnotation({ id: 2, status: "resolved" })]);

    await expect.element(screen.getByText("1 pending, 1 resolved")).toBeVisible();
  });

  test("lists pending annotations before resolved ones", async () => {
    const resolved = anAnnotation({ id: 1, status: "resolved", note: "done one" });
    const { screen } = await show([resolved, pending(2, "open one")]);

    const notes = [...screen.container.querySelectorAll(".dbb-annotation-note")].map(
      (node) => node.textContent,
    );
    expect(notes).toEqual(["open one", "done one"]);
  });

  test("Refresh loads the list again", async () => {
    const { screen, calls } = await show([pending(1)]);

    await screen.getByRole("button", { name: "Refresh" }).click();

    await expect.poll(() => calls.map((call) => call.url)).toEqual(["/_debugbar/annotations"]);
  });

  test("Copy pending as markdown puts the markdown on the clipboard", async () => {
    const { screen, written } = await show([pending(1)], "- one");

    await screen.getByRole("button", { name: "Copy pending as markdown" }).click();

    await expect.poll(() => written).toEqual(["- one"]);
  });

  test("Copy pending as markdown cannot be used when nothing is pending", async () => {
    const { screen } = await show([anAnnotation({ status: "resolved" })]);

    await expect
      .element(screen.getByRole("button", { name: "Copy pending as markdown" }))
      .toBeDisabled();
  });

  test("shows a new annotation when the store changes", async () => {
    const { screen, store } = await show([]);

    store.state.annotations = [pending(1, "late note")];
    store.notify();

    await expect.element(screen.getByText("late note")).toBeVisible();
  });
});
