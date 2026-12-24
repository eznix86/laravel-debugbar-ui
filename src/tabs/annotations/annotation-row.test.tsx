import { afterEach, describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { AnnotationRow } from "~/tabs/annotations/annotation-row.tsx";
import { anAnnotation, answering, barWith } from "~/testing/bar.tsx";
import type { Annotation } from "~/types/annotation.ts";

const boot = { editor: "vscode", root: "/app" };

async function show(item: Annotation, others: Annotation[] = []) {
  const { api, calls } = answering(() => new Response("{}"));
  const { wrapper, store } = barWith({ api, boot });
  store.state.annotations = [item, ...others];
  const written: string[] = [];
  const copier = async (text: string) => {
    written.push(text);
    return true;
  };
  const screen = await render(<AnnotationRow item={item} copier={copier} />, { wrapper });
  return { screen, calls, written };
}

afterEach(() => {
  document.getElementById("title")?.remove();
});

describe("an annotation in the list", () => {
  test("shows the note, the path and the selector", async () => {
    const { screen } = await show(
      anAnnotation({ note: "Too small", path: "/orders", selector: "main > h1" }),
    );

    await expect.element(screen.getByText("Too small")).toBeVisible();
    await expect.element(screen.getByText("/orders")).toBeVisible();
    await expect.element(screen.getByText("main > h1")).toBeVisible();
  });

  test("shows its number", async () => {
    const { screen } = await show(anAnnotation({ id: 2 }), []);

    await expect.element(screen.getByText("1", { exact: true })).toBeVisible();
  });

  test("shows the name of the component and its file as a link", async () => {
    const { screen } = await show(
      anAnnotation({
        component: { framework: "vue", name: "OrderTitle", file: "/app/OrderTitle.vue" },
      }),
    );

    const lines = [...screen.container.querySelectorAll(".dbb-annotation-line")];
    expect(lines.map((line) => line.textContent)).toContain("OrderTitle /app/OrderTitle.vue");
    await expect
      .element(screen.getByRole("link", { name: /OrderTitle\.vue/ }))
      .toHaveAttribute("href", "vscode://file/app/OrderTitle.vue:1");
  });

  test("shows the page file and the view file", async () => {
    const { screen } = await show(
      anAnnotation({
        page_file: "resources/js/Orders.vue",
        view_file: "resources/views/orders.php",
      }),
    );

    await expect.element(screen.getByText("resources/js/Orders.vue")).toBeVisible();
    await expect.element(screen.getByText("resources/views/orders.php")).toBeVisible();
  });

  test("says when the element of a pending annotation is not on the page any more", async () => {
    const { screen } = await show(
      anAnnotation({ selector: "#gone", element: { tag: "div", text: "Old" } }),
    );

    await expect
      .element(screen.getByText("The element is not on this page anymore."))
      .toBeVisible();
  });

  test("says nothing when the element is on the page", async () => {
    const title = document.createElement("h1");
    title.id = "title";
    title.textContent = "Orders";
    document.body.append(title);

    const { screen } = await show(anAnnotation({ selector: "#title" }));

    await expect
      .element(screen.getByText("The element is not on this page anymore."))
      .not.toBeInTheDocument();
  });

  test("says nothing about an annotation of another page", async () => {
    const { screen } = await show(anAnnotation({ path: "/users", selector: "#gone" }));

    await expect
      .element(screen.getByText("The element is not on this page anymore."))
      .not.toBeInTheDocument();
  });

  test("says nothing about a resolved annotation", async () => {
    const { screen } = await show(anAnnotation({ status: "resolved", selector: "#gone" }));

    await expect
      .element(screen.getByText("The element is not on this page anymore."))
      .not.toBeInTheDocument();
  });

  test("a pending annotation offers Resolve, a resolved one offers Reopen", async () => {
    const pending = await show(anAnnotation());
    const resolved = await show(anAnnotation({ id: 2, status: "resolved" }));

    await expect.element(pending.screen.getByRole("button", { name: "Resolve" })).toBeVisible();
    await expect.element(resolved.screen.getByRole("button", { name: "Reopen" })).toBeVisible();
  });

  test("Resolve sets the status to resolved", async () => {
    const { screen, calls } = await show(anAnnotation({ id: 5 }));

    await screen.getByRole("button", { name: "Resolve" }).click();

    await expect
      .poll(() => calls[0])
      .toMatchObject({
        url: "/_debugbar/annotations/5",
        method: "PATCH",
        body: { status: "resolved" },
      });
  });

  test("Reopen sets the status back to pending", async () => {
    const { screen, calls } = await show(anAnnotation({ id: 5, status: "resolved" }));

    await screen.getByRole("button", { name: "Reopen" }).click();

    await expect.poll(() => calls[0]?.body).toEqual({ status: "pending" });
  });

  test("Delete removes the annotation", async () => {
    const { screen, calls } = await show(anAnnotation({ id: 5 }));

    await screen.getByRole("button", { name: "Delete" }).click();

    await expect
      .poll(() => calls[0])
      .toMatchObject({ url: "/_debugbar/annotations/5", method: "DELETE" });
  });

  test("Copy puts the markdown of that annotation on the clipboard", async () => {
    const { screen, calls, written } = await show(anAnnotation({ id: 5 }));

    await screen.getByRole("button", { name: "Copy" }).click();

    await expect.poll(() => written).toEqual(["{}"]);
    expect(calls[0].url).toBe("/_debugbar/annotations?format=markdown&id=5");
  });

  test("shows a note with markup as text", async () => {
    const hostile = '<img src=x onerror="window.pwned = true">';

    const { screen } = await show(anAnnotation({ note: hostile, selector: hostile }));

    expect(screen.container.querySelector("img")).toBeNull();
    await expect.element(screen.getByText(hostile).first()).toBeVisible();
  });
});
