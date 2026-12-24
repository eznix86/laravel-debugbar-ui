import type { Store } from "~/store/create-store.ts";

type Drag = { x: number; y: number; moved: boolean };

export function cornerDrag(root: HTMLElement, store: Store) {
  let drag: Drag | null = null;
  let dragged = false;

  const snapFrom = (dropped: DOMRect) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const placed = root.getBoundingClientRect();
    root.animate(
      [
        { translate: `${dropped.left - placed.left}px ${dropped.top - placed.top}px` },
        { translate: "0 0" },
      ],
      { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
  };

  return {
    down: (event: PointerEvent) => {
      if (event.button !== 0) return;
      drag = { x: event.clientX, y: event.clientY, moved: false };
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      event.preventDefault();
    },
    move: (event: PointerEvent) => {
      if (!drag || Math.hypot(event.clientX - drag.x, event.clientY - drag.y) <= 4) return;
      drag.moved = true;
      root.style.translate =
        store.state.dock === "bottom"
          ? `${event.clientX - drag.x}px 0`
          : `0 ${event.clientY - drag.y}px`;
    },
    up: (event: PointerEvent) => {
      if (!drag) return;
      const { dock } = store.state;
      dragged = drag.moved;
      if (drag.moved) {
        const dropped = root.getBoundingClientRect();
        root.style.translate = "";
        const corner =
          dock === "bottom"
            ? event.clientX < window.innerWidth / 2
              ? "left"
              : "right"
            : event.clientY < window.innerHeight / 2
              ? "top"
              : "bottom";
        store.setCorner(dock, corner);
        snapFrom(dropped);
      }
      drag = null;
    },
    consumeDrag: (): boolean => {
      const was = dragged;
      dragged = false;
      return was;
    },
  };
}
