import { describe, expect, test } from "vite-plus/test";

import { componentOf } from "~/annotations/component-of.ts";

describe("the component of an element", () => {
  test("is null when no framework left a mark", () => {
    expect(componentOf(document.createElement("div"))).toBeNull();
  });

  test("finds a Vue component", () => {
    const node = document.createElement("div");
    Object.assign(node, { __vueParentComponent: { type: { __file: "/app/A.vue", name: "A" } } });

    expect(componentOf(node)?.framework).toBe("vue");
  });

  test("finds a Svelte component", () => {
    const node = document.createElement("div");
    Object.assign(node, { __svelte_meta: { loc: { file: "src/A.svelte" } } });

    expect(componentOf(node)?.framework).toBe("svelte");
  });

  test("finds a React component", () => {
    const node = document.createElement("div");
    Object.assign(node, { __reactFiber$k: { type: function Card() {} } });

    expect(componentOf(node)?.framework).toBe("react");
  });

  test("takes Vue before React when both are there", () => {
    const node = document.createElement("div");
    Object.assign(node, {
      __vueParentComponent: { type: { __file: "/app/A.vue", name: "A" } },
      __reactFiber$k: { type: function Card() {} },
    });

    expect(componentOf(node)?.framework).toBe("vue");
  });

  test("goes on to the next framework when one adapter throws", () => {
    const node = document.createElement("div");
    Object.defineProperty(node, "__vueParentComponent", {
      get() {
        throw new Error("proxy trap");
      },
    });
    Object.assign(node, { __svelte_meta: { loc: { file: "src/A.svelte" } } });

    expect(componentOf(node)?.framework).toBe("svelte");
  });
});
