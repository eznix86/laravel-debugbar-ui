import { afterEach, describe, expect, test } from "vite-plus/test";

import { closeAll, open, type Opened } from "~tests/browser/open.ts";

afterEach(closeAll);

const hosts = ["plain", "aggressive"] as const;

async function pickTheOrderLink(opened: Opened) {
  await opened.bar.getByRole("button", { name: "Annotate" }).click();
  await expect
    .poll(() => opened.document.documentElement.classList.contains("dbb-picking"))
    .toBe(true);
  await opened.bar.getByRole("link", { name: "Order list" }).click({ force: true });
  await expect.element(opened.bar.getByRole("dialog", { name: "Annotation" })).toBeVisible();
}

async function addNote(opened: Opened, text: string) {
  await pickTheOrderLink(opened);
  await opened.bar.getByRole("textbox", { name: "Note" }).fill(text);
  await opened.bar.getByRole("button", { name: "Save" }).click();
  await expect.element(opened.bar.getByRole("dialog")).not.toBeInTheDocument();
}

describe.each(hosts)("annotating on the %s page", (page) => {
  test("the note popup opens below the picked element and inside the window", async () => {
    const opened = await open({ record: "rust/orders", page });

    await pickTheOrderLink(opened);

    const dialog = (opened.root as ShadowRoot).querySelector(".dbb-popup") as HTMLElement;
    const link = opened.document.querySelector<HTMLElement>('a[href="#orders"]')!;
    const box = dialog.getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(link.getBoundingClientRect().bottom);
    expect(box.right).toBeLessThanOrEqual(opened.window.innerWidth);
  });

  test("the note popup keeps its own text style", async () => {
    const opened = await open({ record: "rust/orders", page });

    await pickTheOrderLink(opened);

    const field = (opened.root as ShadowRoot).querySelector(".dbb-popup-note") as HTMLElement;
    const style = opened.window.getComputedStyle(field);
    expect([style.textTransform, style.letterSpacing]).toEqual(["none", "normal"]);
  });

  test("a saved note shows in the Annotations tab", async () => {
    const opened = await open({ record: "rust/orders", page });
    await addNote(opened, "Link is too small");

    await opened.bar.getByRole("button", { name: /^Annotations/ }).click();

    await expect.element(opened.bar.getByText("Link is too small")).toBeVisible();
  });

  test("a saved note gets a pin on the page", async () => {
    const opened = await open({ record: "rust/orders", page });
    await addNote(opened, "Link is too small");

    await expect.element(opened.bar.getByRole("button", { name: "Annotation 2" })).toBeVisible();
  });

  test("a click on a pin edits the note", async () => {
    const opened = await open({ record: "rust/orders", page });
    await addNote(opened, "Link is too small");

    await opened.bar.getByRole("button", { name: "Annotation 2" }).click();

    await expect
      .element(opened.bar.getByRole("textbox", { name: "Note" }))
      .toHaveValue("Link is too small");
  });

  test("Resolve in the popup takes the pin away", async () => {
    const opened = await open({ record: "rust/orders", page });
    await addNote(opened, "Link is too small");
    await opened.bar.getByRole("button", { name: "Annotation 2" }).click();

    await opened.bar.getByRole("button", { name: "Resolve" }).click();

    await expect
      .element(opened.bar.getByRole("button", { name: "Annotation 2" }))
      .not.toBeInTheDocument();
  });
});

describe("picking and the page", () => {
  test("Escape stops picking and the page gets its clicks back", async () => {
    const opened = await open({ record: "rust/orders" });
    await opened.bar.getByRole("button", { name: "Annotate" }).click();
    await expect
      .poll(() => opened.document.documentElement.classList.contains("dbb-picking"))
      .toBe(true);

    opened.document.body.dispatchEvent(
      new (opened.window as unknown as typeof globalThis).KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
      }),
    );

    await expect
      .poll(() => opened.document.documentElement.classList.contains("dbb-picking"))
      .toBe(false);
  });

  test("a click on the page while picking does not follow the link", async () => {
    const opened = await open({ record: "rust/orders" });
    const before = opened.window.location.href;

    await pickTheOrderLink(opened);

    expect(opened.window.location.href).toBe(before);
  });

  test("the page keeps no listener of ours after picking", async () => {
    const opened = await open({ record: "rust/orders" });
    await pickTheOrderLink(opened);
    await opened.bar.getByRole("button", { name: "Cancel" }).click();
    const win = opened.window as unknown as typeof globalThis;
    const link = opened.document.querySelector("a")!;
    const click = new win.MouseEvent("click", { bubbles: true, cancelable: true });
    link.addEventListener("click", (event) => event.preventDefault(), { once: true });

    link.dispatchEvent(click);

    expect(opened.document.documentElement.classList.contains("dbb-picking")).toBe(false);
    expect(opened.root.querySelector(".dbb-popup")).toBeNull();
  });
});

describe("a hostile note", () => {
  test("is shown as text in the list and on its pin", async () => {
    const opened = await open({ record: "hostile" });
    const hostile = '<img src=x onerror="window.__pwned=true">';
    await addNote(opened, hostile);

    await opened.bar.getByRole("button", { name: /^Annotations/ }).click();

    await expect.element(opened.bar.getByText(hostile).first()).toBeVisible();
    expect(opened.window.__pwned).toBeUndefined();
    expect(opened.root.querySelectorAll("img")).toHaveLength(0);
  });
});
