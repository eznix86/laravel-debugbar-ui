import { afterEach, describe, expect, test } from "vite-plus/test";

import { createApi } from "~/api.ts";
import { createAnnotations } from "~/annotations/create-annotations.ts";
import { createStore } from "~/store/create-store.ts";
import { memoryStorage } from "~/testing/bar.tsx";
import { fill } from "~/testing/dom.ts";

function setup() {
  const store = createStore({ storage: memoryStorage() });
  const api = createApi(() => Promise.reject(new Error("offline")), "/_debugbar");
  return { store, annotations: createAnnotations({ store, api }) };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("picking an element", () => {
  test("stops picking and opens a popup for the element", () => {
    fill(document.body, "<main><h1>Orders</h1></main>");
    const { store, annotations } = setup();
    annotations.setPicking(true);

    annotations.pick(document.querySelector("h1")!);

    expect([store.state.picking, store.state.popup?.selector]).toEqual([false, "body > main > h1"]);
  });

  test("keeps what is needed to save the note", () => {
    fill(document.body, '<main><h1 id="top">Orders</h1></main>');
    const { store, annotations } = setup();

    annotations.pick(document.querySelector("h1")!);

    expect(store.state.popup?.element).toEqual({
      tag: "h1",
      text: "Orders",
      id: "top",
      classes: [],
    });
  });

  test("names the framework component of the element", () => {
    fill(document.body, "<main><h1>Orders</h1></main>");
    const heading = document.querySelector("h1")!;
    Object.assign(heading, { __svelte_meta: { loc: { file: "src/Title.svelte" } } });
    const { store, annotations } = setup();

    annotations.pick(heading);

    expect(store.state.popup?.component).toEqual({
      framework: "svelte",
      name: "Title",
      file: "src/Title.svelte",
    });
  });
});
