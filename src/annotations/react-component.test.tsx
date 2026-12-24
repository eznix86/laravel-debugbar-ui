import { describe, expect, test } from "vite-plus/test";

import { reactComponent } from "~/annotations/react-component.ts";

type Fiber = {
  type?: unknown;
  return?: Fiber | null;
  _debugStack?: { stack: string };
  _debugSource?: { fileName: string };
};

function withFiber(fiber: Fiber, key = "__reactFiber$abc") {
  const node = document.createElement("div");
  Object.assign(node, { [key]: fiber });
  return node;
}

function Card() {}
function Layout() {}

describe("the React component of an element", () => {
  test("is the nearest named component up the fiber chain", () => {
    const node = withFiber({ type: Card, return: { type: Layout } });

    expect(reactComponent(node)).toEqual({ framework: "react", name: "Card", file: null });
  });

  test("skips a tag name and takes the component above it", () => {
    const node = withFiber({ type: "div", return: { type: Card } });

    expect(reactComponent(node)?.name).toBe("Card");
  });

  test.each([["ThemeProvider"], ["UserContext"], ["ErrorBoundary"], ["Memo"], ["ForwardRef"]])(
    "skips the wrapper %s",
    (name) => {
      const wrapper = { [name]: function () {} }[name];
      const node = withFiber({ type: wrapper, return: { type: Card } });

      expect(reactComponent(node)?.name).toBe("Card");
    },
  );

  test("reads the name of a memo or forwardRef object", () => {
    const node = withFiber({ type: { render: Card } });

    expect(reactComponent(node)?.name).toBe("Card");
  });

  test("uses the display name when there is one", () => {
    const named = Object.assign(function () {}, { displayName: "Pretty" });

    expect(reactComponent(withFiber({ type: named }))?.name).toBe("Pretty");
  });

  test("gives the file from the debug source", () => {
    const node = withFiber({ type: Card, _debugSource: { fileName: "/app/src/Card.tsx" } });

    expect(reactComponent(node)?.file).toBe("/app/src/Card.tsx");
  });

  test("skips a component whose file is in node_modules", () => {
    const library = { type: Card, _debugSource: { fileName: "/app/node_modules/ui/Card.js" } };
    const node = withFiber({ ...library, return: { type: Layout } });

    expect(reactComponent(node)?.name).toBe("Layout");
  });

  test("reads the component and file from a debug stack", () => {
    const stack = "Error\n    at Card (http://localhost:5173/src/Card.tsx:12:5)";
    const node = withFiber({ _debugStack: { stack } });

    expect(reactComponent(node)).toEqual({
      framework: "react",
      name: "Card",
      file: "/src/Card.tsx",
    });
  });

  test("ignores a debug stack frame from node_modules", () => {
    const stack = "Error\n    at Card (http://localhost:5173/node_modules/.vite/react.js:1:1)";
    const node = withFiber({ _debugStack: { stack }, type: Layout });

    expect(reactComponent(node)?.name).toBe("Layout");
  });

  test("finds the fiber on the older internal instance key", () => {
    const node = withFiber({ type: Card }, "__reactInternalInstance$xyz");

    expect(reactComponent(node)?.name).toBe("Card");
  });

  test("finds the fiber on a parent of the element", () => {
    const parent = withFiber({ type: Card });
    const child = parent.appendChild(document.createElement("span"));

    expect(reactComponent(child)?.name).toBe("Card");
  });

  test("is null for a plain element", () => {
    expect(reactComponent(document.createElement("div"))).toBeNull();
  });
});
