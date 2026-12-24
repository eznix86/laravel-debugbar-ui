import { afterEach, describe, expect, test } from "vite-plus/test";

import { elementInfo, selectorOf, textOf } from "~/annotations/selector.ts";
import { fill } from "~/testing/dom.ts";

function page(html: string): HTMLElement {
  fill(document.body, html);
  return document.body;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("the selector of an element", () => {
  test("is html for the root element", () => {
    expect(selectorOf(document.documentElement)).toBe("html");
  });

  test("is the id when the id is unique", () => {
    page('<main><p id="intro">Hello</p></main>');

    expect(selectorOf(document.getElementById("intro")!)).toBe("#intro");
  });

  test("escapes an id that has special characters", () => {
    page('<p id="a:b">Hello</p>');

    expect(selectorOf(document.getElementById("a:b")!)).toBe("#a\\:b");
  });

  test("ignores an id that is used twice", () => {
    page('<main><p id="x">One</p><p id="x">Two</p></main>');

    const selector = selectorOf(document.querySelectorAll("p")[1]);

    expect(selector).toBe("body > main > p:nth-of-type(2)");
  });

  test("numbers an element among siblings of the same tag", () => {
    page("<ul><li>A</li><li>B</li><li>C</li></ul>");

    expect(selectorOf(document.querySelectorAll("li")[2])).toBe("body > ul > li:nth-of-type(3)");
  });

  test("a lone element has no number", () => {
    page("<section><h2>Title</h2></section>");

    expect(selectorOf(document.querySelector("h2")!)).toBe("body > section > h2");
  });

  test("uses a unique test attribute and stops there", () => {
    page('<main><div><button data-testid="save">Save</button></div></main>');

    expect(selectorOf(document.querySelector("button")!)).toBe('button[data-testid="save"]');
  });

  test("keeps going up when the attribute is unique only among siblings", () => {
    page('<main><form id="a"><input name="q"></form><form id="b"><input name="q"></form></main>');

    const selector = selectorOf(document.querySelector("#b input")!);

    expect(selector).toBe('#b > input[name="q"]');
  });

  test("stops after three parts once the selector is unique", () => {
    page("<main><div><div><div><span>deep</span></div></div></div></main>");

    const selector = selectorOf(document.querySelector("span")!);

    expect(selector).toBe("div > div > span");
  });

  test("picks the element it names", () => {
    page("<main><ul><li>A</li><li>B</li></ul><ul><li>C</li></ul></main>");
    const target = document.querySelectorAll("li")[2];

    const found = document.querySelector(selectorOf(target));

    expect(found).toBe(target);
  });
});

describe("the text of an element", () => {
  test("collapses white space", () => {
    page("<p>  Order \n\n  list  </p>");

    expect(textOf(document.querySelector("p")!)).toBe("Order list");
  });

  test("is cut at 120 characters", () => {
    page(`<p>${"a".repeat(200)}</p>`);

    expect(textOf(document.querySelector("p")!)).toHaveLength(120);
  });

  test("works for an SVG element", () => {
    page('<svg><text id="t">Chart</text></svg>');

    expect(textOf(document.getElementById("t")!)).toBe("Chart");
  });
});

describe("the info about an element", () => {
  test("gives the tag, the text and the id", () => {
    page('<h1 id="top" class="title">Orders</h1>');

    const { tag, text, id } = elementInfo(document.querySelector("h1")!);

    expect([tag, text, id]).toEqual(["h1", "Orders", "top"]);
  });

  test("has no id when the element has none", () => {
    page("<h1>Orders</h1>");

    expect(elementInfo(document.querySelector("h1")!).id).toBeNull();
  });

  test.each([
    ["css-1x2y3z"],
    ["sc-bdfBwQ"],
    ["jsx-123456"],
    ["svelte-abc123"],
    ["md:flex"],
    ["w-1/2"],
    ["a1b2c3d4e5"],
  ])("leaves out the generated class %s", (name) => {
    page(`<p class="card ${name}">Hi</p>`);

    expect(elementInfo(document.querySelector("p")!).classes).toEqual(["card"]);
  });

  test("keeps at most six classes", () => {
    page('<p class="a b c d e f g h">Hi</p>');

    expect(elementInfo(document.querySelector("p")!).classes).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
      "f",
    ]);
  });
});
