import { useRef } from "preact/hooks";
import { classes } from "~/ui/classes.ts";

type Props = {
  onResize: (x: number, y: number) => void;
  onResizeEnd?: () => void;
  class?: string;
};

export function ResizeHandle({ onResize, onResizeEnd, class: className }: Props) {
  const dragging = useRef(false);
  return (
    <div
      data-dbb-resize-handle
      class={classes("dbb-resize", className)}
      aria-hidden="true"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        dragging.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.preventDefault();
      }}
      onPointerMove={(event) => dragging.current && onResize(event.clientX, event.clientY)}
      onPointerUp={() => {
        if (!dragging.current) return;
        dragging.current = false;
        onResizeEnd?.();
      }}
      onPointerCancel={() => {
        dragging.current = false;
      }}
    />
  );
}
