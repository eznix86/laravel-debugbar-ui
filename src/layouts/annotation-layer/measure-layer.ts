import { annotationNumber, isPending } from "~/annotations/order.ts";
import {
  layerArea,
  placeLabel,
  placePin,
  placePopup,
  type Point,
} from "~/layouts/annotation-layer/place.ts";
import type { State } from "~/store/state.ts";

export type PlacedOutline = { left: number; top: number; width: number; height: number };

export type PlacedPin = {
  id: number;
  number: number;
  note: string;
  left: number;
  top: number;
  hidden: boolean;
};

export type Placed = {
  outline: PlacedOutline | null;
  label: Point | null;
  popup: Point | null;
  pins: PlacedPin[];
};

export const nothingPlaced: Placed = { outline: null, label: null, popup: null, pins: [] };

export type MeasureInput = {
  state: State;
  root: HTMLElement;
  hover: Element | null;
  label: HTMLElement | null;
  popup: HTMLElement | null;
  pathname: string;
  resolve: (item: State["annotations"][number]) => Element | null;
  previous: Placed;
};

const sizeOf = (node: HTMLElement) => ({ width: node.offsetWidth, height: node.offsetHeight });

export function measureLayer(input: MeasureInput): Placed {
  const { state, root, hover, label, popup, pathname, resolve, previous } = input;
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  const area = layerArea(state.view, state.dock, sizeOf(root), viewport);

  const focused = state.picking ? hover : (state.popup?.target ?? null);
  const rect = focused?.isConnected ? focused.getBoundingClientRect() : null;

  const target = state.popup?.target;
  const targetRect = target?.isConnected ? target.getBoundingClientRect() : null;

  const pins = state.annotations
    .filter((item) => isPending(item) && item.path === pathname)
    .flatMap((item) => {
      const element = resolve(item);
      if (!element) return [];
      const place = placePin(element.getBoundingClientRect(), area);
      return [
        {
          id: item.id,
          number: annotationNumber(state.annotations, item),
          note: item.note,
          ...place,
        },
      ];
    });

  return {
    outline: rect
      ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
      : null,
    label: rect && state.picking && label ? placeLabel(rect, sizeOf(label), viewport.width) : null,
    popup:
      state.popup && popup && targetRect
        ? placePopup(targetRect, sizeOf(popup), area)
        : previous.popup,
    pins,
  };
}

export const samePlaced = (a: Placed, b: Placed): boolean =>
  JSON.stringify(a) === JSON.stringify(b);
