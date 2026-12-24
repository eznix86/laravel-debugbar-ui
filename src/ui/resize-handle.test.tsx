import { describe, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-preact";

import { ResizeHandle } from "~/ui/resize-handle.tsx";

function Stage({
  onResize,
  onEnd,
}: {
  onResize: (x: number, y: number) => void;
  onEnd: () => void;
}) {
  return (
    <div style="position:fixed;inset:0">
      <style>{".handle{display:block;width:20px;height:20px}"}</style>
      <div style="position:absolute;left:10px;top:10px;width:20px;height:20px">
        <ResizeHandle onResize={onResize} onResizeEnd={onEnd} class="handle" />
      </div>
      <div
        data-testid="drop"
        style="position:absolute;left:120px;top:10px;width:20px;height:20px"
      />
    </div>
  );
}

const handleOf = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.baseElement.querySelector(".handle") as HTMLElement;

describe("resize handle", () => {
  test("dragging reports the pointer position", async () => {
    const moves: [number, number][] = [];
    const screen = await render(<Stage onResize={(x, y) => moves.push([x, y])} onEnd={() => {}} />);

    await userEvent.dragAndDrop(
      handleOf(screen),
      screen.baseElement.querySelector("[data-testid=drop]") as HTMLElement,
    );

    expect(moves.at(-1)).toEqual([130, 20]);
  });

  test("letting go tells the caller once", async () => {
    let ended = 0;
    const screen = await render(<Stage onResize={() => {}} onEnd={() => (ended += 1)} />);

    await userEvent.dragAndDrop(
      handleOf(screen),
      screen.baseElement.querySelector("[data-testid=drop]") as HTMLElement,
    );

    expect(ended).toBe(1);
  });

  test("moving the pointer over the handle without pressing reports nothing", async () => {
    const moves: [number, number][] = [];
    const screen = await render(<Stage onResize={(x, y) => moves.push([x, y])} onEnd={() => {}} />);

    await userEvent.hover(handleOf(screen));

    expect(moves).toEqual([]);
  });
});
