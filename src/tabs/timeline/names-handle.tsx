import { useRef } from "preact/hooks";
import { keyNames } from "~/tabs/timeline/layout-math.ts";

export type HandleMeasure = { height: number; now: number; min: number; max: number };

type Props = {
  measure: HandleMeasure;
  width: () => number;
  onDrag: (width: number) => void;
  onCommit: (width: number) => void;
  onReset: () => void;
};

export function NamesHandle({ measure, width, onDrag, onCommit, onReset }: Props) {
  const drag = useRef<{ x: number; width: number; last: number } | null>(null);

  return (
    <div class="dbb-tl-resizer">
      <div
        class="dbb-tl-handle"
        role="separator"
        aria-orientation="vertical"
        aria-label="Name column width"
        aria-valuemin={measure.min}
        aria-valuemax={measure.max}
        aria-valuenow={measure.now}
        tabIndex={0}
        data-names-handle=""
        style={`position:absolute;height:${measure.height}px`}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const start = width();
          drag.current = { x: event.clientX, width: start, last: start };
          event.currentTarget.setPointerCapture(event.pointerId);
          event.preventDefault();
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          drag.current.last = drag.current.width + event.clientX - drag.current.x;
          onDrag(drag.current.last);
        }}
        onPointerUp={() => {
          if (!drag.current) return;
          const { last } = drag.current;
          drag.current = null;
          onCommit(last);
        }}
        onPointerCancel={() => {
          if (!drag.current) return;
          const { last } = drag.current;
          drag.current = null;
          onCommit(last);
        }}
        onDblClick={onReset}
        onKeyDown={(event) => {
          const next = keyNames(event.key, width(), measure, event.shiftKey);
          if (next === null) return;
          event.preventDefault();
          onCommit(next);
        }}
      />
    </div>
  );
}
