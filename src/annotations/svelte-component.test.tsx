import { describe, expect, test } from "vite-plus/test";

import { svelteComponent } from "~/annotations/svelte-component.ts";

const withFile = (file: unknown) => {
  const node = document.createElement("div");
  Object.assign(node, { __svelte_meta: { loc: { file } } });
  return node;
};

describe("the Svelte component of an element", () => {
  test("is named after its file", () => {
    expect(svelteComponent(withFile("src/lib/Card.svelte"))).toEqual({
      framework: "svelte",
      name: "Card",
      file: "src/lib/Card.svelte",
    });
  });

  test("is found on a parent of the element", () => {
    const parent = withFile("src/routes/Page.svelte");
    const child = parent.appendChild(document.createElement("span"));

    expect(svelteComponent(child)?.name).toBe("Page");
  });

  test("ignores a file from node_modules", () => {
    expect(svelteComponent(withFile("node_modules/ui/Button.svelte"))).toBeNull();
  });

  test("ignores a missing file", () => {
    expect(svelteComponent(withFile(undefined))).toBeNull();
  });

  test("is null for a plain element", () => {
    expect(svelteComponent(document.createElement("div"))).toBeNull();
  });
});
