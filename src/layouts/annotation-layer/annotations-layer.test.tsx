import { afterEach, describe, expect, test } from "vite-plus/test";
import { render } from "vitest-browser-preact";

import { AnnotationsLayer } from "~/layouts/annotation-layer/annotations-layer.tsx";
import { anAnnotation, answering, barWith } from "~/testing/bar.tsx";
import type { Annotation } from "~/types/annotation.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

type Page = {
  title: HTMLElement;
  clicks: string[];
  host: HTMLElement;
  insideBar: HTMLButtonElement;
};

function aPage(): Page {
  const clicks: string[] = [];
  const title = document.createElement("h1");
  title.id = "title";
  title.textContent = "Orders";
  for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
    title.addEventListener(type, () => void clicks.push(type));
  }
  const host = document.createElement("laravel-debugbar");
  const shadow = host.attachShadow({ mode: "open" });
  const insideBar = document.createElement("button");
  insideBar.textContent = "In the bar";
  shadow.append(insideBar);
  document.body.append(title, host);
  return { title, clicks, host, insideBar };
}

async function show(annotations: Annotation[] = [], routes?: Parameters<typeof answering>[0]) {
  const page = aPage();
  const { api, calls } = answering(routes ?? (() => json(annotations)));
  const { wrapper, store, bar } = barWith({ api, host: page.host });
  store.state.annotations = annotations;
  const root = document.createElement("div");
  const screen = await render(<AnnotationsLayer root={root} />, { wrapper });
  return { screen, store, bar, calls, page };
}

const fire = (target: Element, type: string, init: EventInit = {}) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, ...init });
  target.dispatchEvent(event);
  return event;
};

const move = (target: Element) =>
  target.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, composed: true }));

const picking = () => document.documentElement.classList.contains("dbb-picking");

afterEach(() => {
  document.getElementById("title")?.remove();
  document.querySelector("laravel-debugbar")?.remove();
});

describe("the annotation layer at rest", () => {
  test("shows no outline, label, popup or pin", async () => {
    const { screen } = await show();

    expect(screen.container.querySelector("#dbb-annotations")).not.toBeNull();
    expect(
      [...screen.container.querySelectorAll(".dbb-outline, .dbb-outline-label")].every(
        (part) => !part.checkVisibility(),
      ),
    ).toBe(true);
    await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
    expect(screen.container.querySelectorAll("button")).toHaveLength(0);
  });

  test("does not swallow a click on the page", async () => {
    const { page } = await show();

    const event = fire(page.title, "click");

    expect([event.defaultPrevented, page.clicks]).toEqual([false, ["click"]]);
  });

  test("does not mark the page as picking", async () => {
    await show();

    expect(picking()).toBe(false);
  });

  test("follows the theme of the bar", async () => {
    const { screen, store } = await show();

    store.setTheme("dark");

    await expect
      .poll(() => screen.container.querySelector("#dbb-annotations")?.getAttribute("data-mode"))
      .toBe("dark");
  });
});

describe("picking an element", () => {
  test("marks the page while picking and unmarks it after", async () => {
    const { bar } = await show();

    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);
    bar.annotations.setPicking(false);

    await expect.poll(picking).toBe(false);
  });

  test("hovering an element shows a label with its tag and selector", async () => {
    const { screen, bar, page } = await show();
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);

    move(page.title);

    await expect.element(screen.getByText("h1 #title")).toBeVisible();
  });

  test("hovering an element outlines it", async () => {
    const { screen, bar, page } = await show();
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);

    move(page.title);

    const outline = screen.container.querySelector<HTMLElement>(".dbb-outline")!;
    await expect.poll(() => outline.checkVisibility()).toBe(true);
    const box = page.title.getBoundingClientRect();
    expect(outline.getBoundingClientRect().width).toBe(box.width);
  });

  test("hovering the bar shows no label", async () => {
    const { screen, bar, page } = await show();
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);
    move(page.title);
    await expect.element(screen.getByText("h1 #title")).toBeVisible();

    move(page.insideBar);

    const label = screen.container.querySelector<HTMLElement>(".dbb-outline-label")!;
    await expect.poll(() => label.checkVisibility()).toBe(false);
  });

  test("shows the label of a hostile element as text", async () => {
    const { screen, bar, page } = await show();
    page.title.id = "x<img src=y onerror=alert(1)>";
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);

    move(page.title);

    expect(screen.container.querySelector("img")).toBeNull();
    await expect.element(screen.getByText(/^h1 /)).toBeVisible();
  });

  test("a click on an element opens the note popup and stops picking", async () => {
    const { screen, store, bar, page } = await show();
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);

    fire(page.title, "click");

    await expect.element(screen.getByRole("dialog", { name: "Annotation" })).toBeVisible();
    expect(store.state.picking).toBe(false);
    await expect.poll(picking).toBe(false);
  });

  test("the picking click and the pointer events before it never reach the page", async () => {
    const { bar, page } = await show();
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);

    const events = ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].map((type) =>
      fire(page.title, type),
    );

    expect(events.map((event) => event.defaultPrevented)).toEqual([true, true, true, true, true]);
    expect(page.clicks).toEqual([]);
  });

  test("the picking click never reaches a window listener the page added before picking", async () => {
    const { bar, page } = await show();
    const seen: string[] = [];
    const listener = () => seen.push("click");
    window.addEventListener("click", listener, true);
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);

    fire(page.title, "click");

    window.removeEventListener("click", listener, true);
    expect(seen).toEqual([]);
  });

  test("a click inside the bar is left alone while picking", async () => {
    const { bar, page } = await show();
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);

    const event = fire(page.insideBar, "click");

    expect(event.defaultPrevented).toBe(false);
  });

  test("clicks reach the page again once picking stops", async () => {
    const { bar, page } = await show();
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);
    bar.annotations.setPicking(false);
    await expect.poll(picking).toBe(false);

    fire(page.title, "click");

    expect(page.clicks).toEqual(["click"]);
  });

  test("Escape stops picking and the page does not see the key", async () => {
    const { store, bar } = await show();
    const seen: string[] = [];
    document.addEventListener("keydown", (event) => seen.push(event.key), { once: true });
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );

    expect([store.state.picking, seen]).toEqual([false, []]);
  });

  test("Escape when nothing is open reaches the page", async () => {
    await show();
    const seen: string[] = [];
    document.addEventListener("keydown", (event) => seen.push(event.key), { once: true });

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );

    expect(seen).toEqual(["Escape"]);
  });
});

describe("the note popup", () => {
  test("Escape closes the popup", async () => {
    const { screen, bar, page } = await show();
    bar.annotations.openPopup({ annotation: null, target: page.title, selector: "#title" });
    await expect.element(screen.getByRole("dialog", { name: "Annotation" })).toBeVisible();

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );

    await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
  });

  test("is placed just below the element it is about", async () => {
    const { screen, bar, page } = await show();

    bar.annotations.openPopup({ annotation: null, target: page.title, selector: "#title" });

    const dialog = screen.getByRole("dialog", { name: "Annotation" });
    await expect
      .poll(() => parseFloat(dialog.element().style.top))
      .toBeCloseTo(page.title.getBoundingClientRect().bottom + 8, 0);
  });

  test("starting to pick closes it", async () => {
    const { screen, bar, page } = await show();
    bar.annotations.openPopup({ annotation: null, target: page.title, selector: "#title" });

    bar.annotations.setPicking(true);

    await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("the pins", () => {
  const pending = anAnnotation({
    id: 1,
    selector: "#title",
    element: { tag: "h1", text: "Orders" },
  });

  test("a pending annotation of this page has a numbered pin", async () => {
    const { screen } = await show([pending]);

    await expect.element(screen.getByRole("button", { name: "Annotation 1" })).toBeVisible();
  });

  test("a pin opens the popup of its annotation", async () => {
    const { screen } = await show([pending]);

    await screen.getByRole("button", { name: "Annotation 1" }).click();

    await expect
      .element(screen.getByRole("textbox", { name: "Note" }))
      .toHaveValue("The title is too small");
  });

  test("a resolved annotation has no pin", async () => {
    const { screen } = await show([{ ...pending, status: "resolved" }]);

    await expect
      .element(screen.getByRole("button", { name: "Annotation 1" }))
      .not.toBeInTheDocument();
  });

  test("an annotation of another page has no pin", async () => {
    const { screen } = await show([{ ...pending, path: "/users" }]);

    await expect
      .element(screen.getByRole("button", { name: "Annotation 1" }))
      .not.toBeInTheDocument();
  });

  test("an annotation whose element is gone has no pin", async () => {
    const { screen } = await show([
      { ...pending, selector: "#gone", element: { tag: "div", text: "Old" } },
    ]);

    await expect
      .element(screen.getByRole("button", { name: "Annotation 1" }))
      .not.toBeInTheDocument();
  });

  test("pending annotations come first in the numbering", async () => {
    const resolved = anAnnotation({ id: 2, status: "resolved", selector: "#title" });
    const { screen } = await show([resolved, pending]);

    await expect.element(screen.getByRole("button", { name: "Annotation 1" })).toBeVisible();
  });
});

describe("keeping the list fresh", () => {
  test("a focus of the window loads the list again", async () => {
    const { calls } = await show();
    const before = calls.length;

    window.dispatchEvent(new Event("focus"));

    await expect.poll(() => calls.length).toBeGreaterThan(before);
  });

  test("a change of address loads the list again", async () => {
    const { calls } = await show();
    const before = calls.length;

    window.dispatchEvent(new PopStateEvent("popstate"));

    await expect.poll(() => calls.length).toBeGreaterThan(before);
  });

  test("an Inertia visit loads the list again", async () => {
    const { calls } = await show();
    const before = calls.length;

    document.dispatchEvent(new Event("inertia:finish"));

    await expect.poll(() => calls.length).toBeGreaterThan(before);
  });

  test("the page is no longer watched once the layer is removed", async () => {
    const { screen, calls } = await show();
    await screen.unmount();
    const before = calls.length;

    window.dispatchEvent(new Event("focus"));
    window.dispatchEvent(new PopStateEvent("popstate"));
    document.dispatchEvent(new Event("inertia:finish"));
    await new Promise((resolve) => setTimeout(resolve, 80));

    expect(calls.length).toBe(before);
  });

  test("picking listeners are removed once the layer is removed while picking", async () => {
    const { screen, bar, page } = await show();
    bar.annotations.setPicking(true);
    await expect.poll(picking).toBe(true);
    await screen.unmount();

    const event = fire(page.title, "click");

    expect([event.defaultPrevented, picking()]).toEqual([false, false]);
  });
});
