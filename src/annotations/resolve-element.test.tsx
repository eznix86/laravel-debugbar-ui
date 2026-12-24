import { afterEach, describe, expect, test } from "vite-plus/test";

import { resolveElement } from "~/annotations/resolve-element.ts";
import { fill } from "~/testing/dom.ts";

function page(html: string) {
  fill(document.body, html);
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("finding the element of an annotation", () => {
  test("finds the element the selector names", () => {
    page("<main><h1>Orders</h1></main>");

    const found = resolveElement(
      { selector: "main > h1", element: { tag: "h1", text: "Orders" } },
      null,
    );

    expect(found).toBe(document.querySelector("h1"));
  });

  test("accepts an annotation that has no element info", () => {
    page("<main><h1>Orders</h1></main>");

    expect(resolveElement({ selector: "h1" }, null)).toBe(document.querySelector("h1"));
  });

  test("is null when nothing matches", () => {
    page("<main></main>");

    expect(
      resolveElement({ selector: "#gone", element: { tag: "div", text: "Old" } }, null),
    ).toBeNull();
  });

  test("is null for a selector that is not valid", () => {
    page("<main></main>");

    expect(resolveElement({ selector: "###", element: {} }, null)).toBeNull();
  });

  test("finds an element that moved when only one has the same tag and text", () => {
    page('<div id="app"><section><p>Welcome back</p></section></div>');

    const found = resolveElement(
      { selector: "#app > p", element: { tag: "p", text: "Welcome back" } },
      null,
    );

    expect(found).toBe(document.querySelector("p"));
  });

  test("gives up when two moved elements have the same text", () => {
    page('<div id="app"><p>Welcome back</p><section><p>Welcome back</p></section></div>');

    const found = resolveElement(
      { selector: "#app > article > p", element: { tag: "p", text: "Welcome back" } },
      null,
    );

    expect(found).toBeNull();
  });

  test("accepts the element when only its text changed after the first word", () => {
    page("<main><h1>Orders (3)</h1></main>");

    const found = resolveElement({ selector: "h1", element: { tag: "h1", text: "Orders" } }, null);

    expect(found).toBe(document.querySelector("h1"));
  });

  test("rejects an element whose text changed from the first word", () => {
    page("<main><h1>Invoices</h1></main>");

    const found = resolveElement({ selector: "h1", element: { tag: "h1", text: "Orders" } }, null);

    expect(found).toBeNull();
  });

  test("rejects an element whose tag changed", () => {
    page("<main><h2>Orders</h2></main>");

    const found = resolveElement({ selector: "h2", element: { tag: "h1", text: "Orders" } }, null);

    expect(found).toBeNull();
  });

  test("never gives the bar itself", () => {
    page("<laravel-debugbar></laravel-debugbar>");
    const host = document.querySelector("laravel-debugbar");

    expect(resolveElement({ selector: "laravel-debugbar" }, host)).toBeNull();
  });
});
