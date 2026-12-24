import { expect } from "vite-plus/test";

import type { Opened } from "~tests/browser/open.ts";

export async function pickTheOrderLink(opened: Opened) {
  await opened.bar.getByRole("button", { name: "Annotate" }).click();
  await expect
    .poll(() => opened.document.documentElement.classList.contains("dbb-picking"))
    .toBe(true);
  await opened.bar.getByRole("link", { name: "Order list" }).click({ force: true });
  await expect.element(opened.bar.getByRole("dialog", { name: "Annotation" })).toBeVisible();
}

export async function addNote(opened: Opened, text: string) {
  await pickTheOrderLink(opened);
  await opened.bar.getByRole("textbox", { name: "Note" }).fill(text);
  await opened.bar.getByRole("button", { name: "Save" }).click();
  await expect.element(opened.bar.getByRole("dialog")).not.toBeInTheDocument();
}
