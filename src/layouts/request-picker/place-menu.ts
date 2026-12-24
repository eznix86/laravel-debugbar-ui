import type { Dock } from "~/store/settings.ts";

export type Placement = { below: boolean; maxHeight: number };

type Box = { top: number; bottom: number };

const room = 220;
const margin = 16;
const smallest = 120;

export function placeMenu(trigger: Box, windowHeight: number, dock: Dock): Placement {
  const above = trigger.top - margin;
  const below = windowHeight - trigger.bottom - margin;
  const opensBelow =
    dock !== "bottom" ? below >= room || below >= above : above < room && below > above;
  return { below: opensBelow, maxHeight: Math.max(opensBelow ? below : above, smallest) };
}

export const samePlacement = (a: Placement | null, b: Placement): boolean =>
  a !== null && a.below === b.below && a.maxHeight === b.maxHeight;
