import type { Dock, View } from "~/store/settings.ts";

export type Box = { left: number; top: number; right: number; bottom: number };

export type Size = { width: number; height: number };

export type Point = { left: number; top: number };

export type PinPlace = Point & { hidden: boolean };

const edge = 8;
const gap = 8;
const labelGap = 4;

export function layerArea(view: View, dock: Dock, covered: Size, viewport: Size): Box {
  const taken = view === "minimized" ? 0 : dock === "bottom" ? covered.height : covered.width;
  return {
    left: edge + (dock === "left" ? taken : 0),
    right: viewport.width - edge - (dock === "right" ? taken : 0),
    top: edge,
    bottom: viewport.height - edge - (dock === "bottom" ? taken : 0),
  };
}

export function placeLabel(rect: Box, label: Size, viewportWidth: number): Point {
  const above = rect.top - label.height - labelGap;
  return {
    left: Math.min(Math.max(rect.left, labelGap), viewportWidth - label.width - labelGap),
    top: above >= labelGap ? above : rect.bottom + labelGap,
  };
}

export function placePopup(rect: Box, popup: Size, area: Box): Point {
  const below = rect.bottom + gap;
  const top =
    below + popup.height > area.bottom && rect.top - gap - popup.height >= area.top
      ? rect.top - gap - popup.height
      : below;
  return {
    left: Math.max(area.left, Math.min(rect.left, area.right - popup.width)),
    top: Math.max(area.top, Math.min(top, area.bottom - popup.height)),
  };
}

export function placePin(rect: Box & Size, area: Box): PinPlace {
  return {
    hidden:
      !rect.width ||
      !rect.height ||
      rect.bottom < 0 ||
      rect.top > area.bottom ||
      rect.right < area.left ||
      rect.left > area.right,
    left: Math.min(rect.right, area.right),
    top: Math.max(rect.top, 0),
  };
}
