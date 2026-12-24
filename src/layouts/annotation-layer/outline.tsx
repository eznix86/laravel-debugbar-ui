import type { Ref } from "preact";
import type { PlacedOutline } from "~/layouts/annotation-layer/measure-layer.ts";
import type { Point } from "~/layouts/annotation-layer/place.ts";

type Props = {
  outline: PlacedOutline | null;
  label: Point | null;
  text: string | null;
  labelRef: Ref<HTMLDivElement>;
};

export function Outline({ outline, label, text, labelRef }: Props) {
  return (
    <>
      <div
        class="dbb-outline"
        hidden={!outline}
        style={
          outline
            ? `left:${outline.left}px;top:${outline.top}px;width:${outline.width}px;height:${outline.height}px`
            : undefined
        }
      />
      <div
        class="dbb-outline-label"
        ref={labelRef}
        hidden={text === null}
        style={label ? `left:${label.left}px;top:${label.top}px` : undefined}
      >
        {text}
      </div>
    </>
  );
}
