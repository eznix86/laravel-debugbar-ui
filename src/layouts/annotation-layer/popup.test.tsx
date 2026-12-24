import { describe, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-preact";

import { Popup } from "~/layouts/annotation-layer/popup.tsx";
import { anAnnotation, answering, barWith } from "~/testing/bar.tsx";
import type { Annotation } from "~/types/annotation.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

async function show(
  annotation: Annotation | null = null,
  routes: Parameters<typeof answering>[0] = () => json({}),
  selector = "main > h1",
) {
  const { api, calls } = answering(routes);
  const { wrapper, store, bar } = barWith({ api });
  bar.annotations.openPopup({ annotation, target: document.body, selector });
  let layouts = 0;
  const screen = await render(
    <Popup
      popup={store.state.popup!}
      position={null}
      popupRef={{ current: null }}
      onLayout={() => void (layouts += 1)}
    />,
    { wrapper },
  );
  return { screen, store, calls, layouts: () => layouts };
}

const note = (screen: Awaited<ReturnType<typeof show>>["screen"]) =>
  screen.getByRole("textbox", { name: "Note" });

describe("the note popup for a new note", () => {
  test("is a dialog named Annotation", async () => {
    const { screen } = await show();

    await expect.element(screen.getByRole("dialog", { name: "Annotation" })).toBeVisible();
  });

  test("shows the selector of the element", async () => {
    const { screen } = await show();

    await expect.element(screen.getByText("main > h1")).toBeVisible();
  });

  test("puts the focus in the note box", async () => {
    const { screen } = await show();

    await expect.element(note(screen)).toHaveFocus();
  });

  test("starts with an empty note box that asks what should change", async () => {
    const { screen } = await show();

    await expect.element(note(screen)).toHaveValue("");
    await expect.element(note(screen)).toHaveAttribute("placeholder", "What should change here?");
  });

  test("offers no Delete or Resolve", async () => {
    const { screen } = await show();

    await expect.element(screen.getByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    await expect.element(screen.getByRole("button", { name: "Resolve" })).not.toBeInTheDocument();
  });

  test("shows no error at first", async () => {
    const { screen } = await show();

    await expect.element(screen.getByText("Write a note first.")).not.toBeInTheDocument();
  });

  test("Save with an empty note asks for a note and sends nothing", async () => {
    const { screen, calls } = await show();

    await screen.getByRole("button", { name: "Save" }).click();

    await expect.element(screen.getByText("Write a note first.")).toBeVisible();
    expect(calls).toEqual([]);
  });

  test("Save sends the typed note", async () => {
    const { screen, calls } = await show();
    await note(screen).fill("Make it bigger");

    await screen.getByRole("button", { name: "Save" }).click();

    await expect
      .poll(() => calls[0]?.body)
      .toMatchObject({ note: "Make it bigger", selector: "main > h1" });
  });

  test("Save closes the popup when the server accepts the note", async () => {
    const { screen, store } = await show();
    await note(screen).fill("Make it bigger");

    await screen.getByRole("button", { name: "Save" }).click();

    await expect.poll(() => store.state.popup).toBeNull();
  });

  test("Cmd+Enter in the note box saves", async () => {
    const { screen, calls } = await show();
    await note(screen).fill("Make it bigger");

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect.poll(() => calls[0]?.method).toBe("POST");
  });

  test("Ctrl+Enter in the note box saves", async () => {
    const { screen, calls } = await show();
    await note(screen).fill("Make it bigger");

    await userEvent.keyboard("{Control>}{Enter}{/Control}");

    await expect.poll(() => calls[0]?.method).toBe("POST");
  });

  test("a plain Enter adds a new line and saves nothing", async () => {
    const { screen, calls } = await show();
    await note(screen).fill("Line one");

    await userEvent.keyboard("{Enter}");

    expect(calls).toEqual([]);
  });

  test("Cancel closes the popup without sending anything", async () => {
    const { screen, store, calls } = await show();

    await screen.getByRole("button", { name: "Cancel" }).click();

    expect([store.state.popup, calls]).toEqual([null, []]);
  });

  test("a note the server refuses stays in the box with the message of the server", async () => {
    const { screen, store } = await show(null, () => json({ message: "Too long." }, 422));
    await note(screen).fill("Make it bigger");

    await screen.getByRole("button", { name: "Save" }).click();

    await expect.element(screen.getByText("Too long.")).toBeVisible();
    await expect.element(note(screen)).toHaveValue("Make it bigger");
    expect(store.state.popup).not.toBeNull();
  });

  test("a failed request says the note was not saved", async () => {
    const { screen } = await show(null, () => Promise.reject(new Error("offline")));
    await note(screen).fill("Make it bigger");

    await screen.getByRole("button", { name: "Save" }).click();

    await expect.element(screen.getByText("The note was not saved.")).toBeVisible();
  });

  test("asks the layer to place the popup again when an error changes its height", async () => {
    const { screen, layouts } = await show();
    const before = layouts();

    await screen.getByRole("button", { name: "Save" }).click();

    await expect.poll(layouts).toBeGreaterThan(before);
  });

  test("shows a selector with markup as text", async () => {
    const hostile = '<img src=x onerror="window.pwned = true">';

    const { screen } = await show(null, undefined, hostile);

    await expect.element(screen.getByText(hostile)).toBeVisible();
    expect(screen.container.querySelector("img")).toBeNull();
  });
});

describe("the note popup for an existing annotation", () => {
  test("starts with the saved note", async () => {
    const { screen } = await show(anAnnotation({ note: "Too small" }));

    await expect.element(note(screen)).toHaveValue("Too small");
  });

  test("Save changes the note of that annotation", async () => {
    const { screen, calls } = await show(anAnnotation({ id: 5 }));
    await note(screen).fill("Changed");

    await screen.getByRole("button", { name: "Save" }).click();

    await expect
      .poll(() => calls[0])
      .toMatchObject({
        url: "/_debugbar/annotations/5",
        method: "PATCH",
        body: { note: "Changed" },
      });
  });

  test("Resolve marks the annotation as resolved and closes the popup", async () => {
    const { screen, store, calls } = await show(anAnnotation({ id: 5 }));

    await screen.getByRole("button", { name: "Resolve" }).click();

    await expect.poll(() => store.state.popup).toBeNull();
    expect(calls[0].body).toEqual({ status: "resolved" });
  });

  test("Delete removes the annotation and closes the popup", async () => {
    const { screen, store, calls } = await show(anAnnotation({ id: 5 }));

    await screen.getByRole("button", { name: "Delete" }).click();

    await expect.poll(() => store.state.popup).toBeNull();
    expect(calls[0].method).toBe("DELETE");
  });

  test("a change the server refuses shows a message and keeps the popup", async () => {
    const { screen, store } = await show(anAnnotation({ id: 5 }), () => json({}, 500));

    await screen.getByRole("button", { name: "Resolve" }).click();

    await expect.element(screen.getByText("The change was not saved.")).toBeVisible();
    expect(store.state.popup).not.toBeNull();
  });
});
