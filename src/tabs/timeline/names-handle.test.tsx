import { describe, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-preact";

import { NamesHandle } from "~/tabs/timeline/names-handle.tsx";

type Calls = { drag: number[]; commit: number[]; reset: number };

async function show(width = 200) {
  const calls: Calls = { drag: [], commit: [], reset: 0 };
  const screen = await render(
    <NamesHandle
      measure={{ height: 300, now: width, min: 180, max: 500 }}
      width={() => width}
      onDrag={(value) => calls.drag.push(value)}
      onCommit={(value) => calls.commit.push(value)}
      onReset={() => (calls.reset += 1)}
    />,
  );
  const handle = screen.getByRole("separator", { name: "Name column width" });
  return { screen, calls, handle };
}

describe("the handle of the name column", () => {
  test("is a separator that tells its width, its smallest and its largest", async () => {
    const { handle } = await show(240);

    await expect.element(handle).toHaveAttribute("aria-valuenow", "240");
    await expect.element(handle).toHaveAttribute("aria-valuemin", "180");
    await expect.element(handle).toHaveAttribute("aria-valuemax", "500");
  });

  test("can be reached by keyboard", async () => {
    const { handle } = await show();

    expect(handle.element().tabIndex).toBe(0);
  });

  test.each([
    ["{ArrowRight}", 216],
    ["{ArrowLeft}", 184],
    ["{Shift>}{ArrowRight}{/Shift}", 264],
    ["{Home}", 180],
    ["{End}", 500],
  ])("the key %s asks for a width of %i", async (keys, width) => {
    const { calls, handle } = await show(200);
    handle.element().focus();

    await userEvent.keyboard(keys);

    expect(calls.commit).toEqual([width]);
  });

  test("another key does nothing", async () => {
    const { calls, handle } = await show();
    handle.element().focus();

    await userEvent.keyboard("a");

    expect(calls.commit).toEqual([]);
  });

  test("a double click asks for the default width", async () => {
    const { calls, handle } = await show();

    handle.element().dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

    expect(calls.reset).toBe(1);
  });

  test("a drag follows the pointer and keeps the last width when it ends", async () => {
    const { calls, handle } = await show(200);
    const element = handle.element();
    const fire = (type: string, clientX: number) =>
      element.dispatchEvent(
        new PointerEvent(type, { pointerId: 1, button: 0, clientX, bubbles: true }),
      );

    fire("pointerdown", 100);
    fire("pointermove", 130);
    fire("pointermove", 160);
    fire("pointerup", 160);

    expect(calls.drag).toEqual([230, 260]);
    expect(calls.commit).toEqual([260]);
  });

  test("a pointer move without a pressed pointer changes nothing", async () => {
    const { calls, handle } = await show();

    handle
      .element()
      .dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 50, bubbles: true }));

    expect(calls.drag).toEqual([]);
  });
});
