import { describe, expect, test } from "vite-plus/test";

import { vueComponent } from "~/annotations/vue-component.ts";

const element = () => document.createElement("div");

describe("the Vue component of an element", () => {
  test("is found on the element itself", () => {
    const node = element();
    Object.assign(node, {
      __vueParentComponent: { type: { __file: "/app/resources/js/Card.vue", __name: "Card" } },
    });

    expect(vueComponent(node)).toEqual({
      framework: "vue",
      name: "Card",
      file: "/app/resources/js/Card.vue",
    });
  });

  test("is found on a parent of the element", () => {
    const parent = element();
    const child = parent.appendChild(element());
    Object.assign(parent, {
      __vueParentComponent: { type: { __file: "/app/Card.vue", name: "Card" } },
    });

    expect(vueComponent(child)?.name).toBe("Card");
  });

  test("falls back to the file name when the component has no name", () => {
    const node = element();
    Object.assign(node, { __vueParentComponent: { type: { __file: "/app/ui/Panel.vue" } } });

    expect(vueComponent(node)?.name).toBe("Panel");
  });

  test("skips a component from node_modules and takes the next one up", () => {
    const node = element();
    Object.assign(node, {
      __vueParentComponent: {
        type: { __file: "/app/node_modules/lib/Button.vue", name: "Button" },
        parent: { type: { __file: "/app/Page.vue", name: "Page" } },
      },
    });

    expect(vueComponent(node)?.name).toBe("Page");
  });

  test("is null when no component comes from the app", () => {
    const node = element();
    Object.assign(node, {
      __vueParentComponent: {
        type: { __file: "/app/node_modules/lib/Button.vue", name: "Button" },
      },
    });

    expect(vueComponent(node)).toBeNull();
  });

  test("is null for a plain element", () => {
    expect(vueComponent(element())).toBeNull();
  });
});
