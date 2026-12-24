export type Span = { left: number; right: number };

export type Place =
  | { side: "before" | "after" | "name" }
  | { side: "right" | "left"; left: number };

type Input = { box: Span; space: Span; names: number; edge: number; width: number };

export const gap = 6;

export function placeTime({ box, space, names, edge, width }: Input): Place {
  const from = Math.max(space.left, names);
  const to = Math.min(space.right, edge);
  if (box.right <= from + 0.5) return { side: "before" };
  if (box.left >= to - 0.5) return { side: "after" };
  if (box.right + gap + width <= to) return { side: "right", left: box.right - space.left + gap };
  if (box.left - gap - width >= from) {
    return { side: "left", left: box.left - space.left - gap - width };
  }
  return { side: "name" };
}

export const dropOrder = ["self", "tokens", "detail", "chip", "slowest", "time"] as const;

export type Drop = (typeof dropOrder)[number];

export function edgeFits(space: Span, names: number, edge: number, markWidth: number): boolean {
  return markWidth <= Math.min(space.right, edge) - Math.max(space.left, names);
}
