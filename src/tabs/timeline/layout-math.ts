const narrowest = 160;

const keyStep: Record<string, number> = { ArrowLeft: -16, ArrowRight: 16 };

export const namesMax = (timelineWidth: number): number =>
  Math.max(narrowest, Math.floor(timelineWidth / 2));

export const namesMin = (timelineWidth: number, widest: number): number =>
  Math.round(Math.max(narrowest, Math.min(timelineWidth * 0.4, widest)));

export type NamesRange = { min: number; max: number };

export const clampNames = (width: number, { min, max }: NamesRange): number =>
  Math.round(Math.min(Math.max(width, min), max));

export function keyNames(
  key: string,
  current: number,
  { min, max }: NamesRange,
  wide: boolean,
): number | null {
  if (key === "Home") return min;
  if (key === "End") return max;
  const step = keyStep[key];
  return step === undefined ? null : current + step * (wide ? 4 : 1);
}

type Metrics = { scrollLeft: number; visible: number; width: number };

export function zoomedScroll(before: Metrics, after: Omit<Metrics, "scrollLeft">): number {
  const center = (before.scrollLeft + before.visible / 2) / before.width;
  return center * after.width - after.visible / 2;
}

type Box = { left: number; top: number; bottom: number };

export function placeTip(
  bar: Box,
  tip: { width: number; height: number },
  names: number,
  viewport: { width: number; height: number },
): { left: number; top: number } {
  const left = Math.min(Math.max(bar.left, names, 8), viewport.width - tip.width - 8);
  const below = bar.bottom + 6;
  const top = below + tip.height > viewport.height - 8 ? bar.top - tip.height - 6 : below;
  return { left, top };
}
