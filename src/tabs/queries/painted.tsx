import type { Piece } from "~/tabs/highlight.ts";

export function Painted({ pieces }: { pieces: Piece[] }) {
  return (
    <>
      {pieces.map(([kind, text], index) =>
        kind ? (
          <span key={index} class={`dbb-syn-${kind}`}>
            {text}
          </span>
        ) : (
          text
        ),
      )}
    </>
  );
}
