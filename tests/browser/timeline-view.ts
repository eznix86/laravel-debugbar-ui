import { expect } from "vite-plus/test";

import { open, openToMeasure, type Opened } from "~tests/browser/open.ts";

export type Dock = { name: string; dock: "bottom" | "right"; width: number };

export const docks: Dock[] = [
  { name: "bottom", dock: "bottom", width: 440 },
  { name: "right 600", dock: "right", width: 600 },
  { name: "right 440", dock: "right", width: 440 },
  { name: "right 280", dock: "right", width: 280 },
];

export const shadow = (opened: Opened) => opened.root as ShadowRoot;

export const scroller = (opened: Opened) =>
  shadow(opened).querySelector(".dbb-tl-scroll") as HTMLElement;

export const timelineRows = (opened: Opened) => [
  ...shadow(opened).querySelectorAll<HTMLElement>(".dbb-tl-row[data-row]"),
];

export const rowNames = (opened: Opened) =>
  timelineRows(opened).map((row) => row.querySelector(".dbb-tl-name")?.textContent);

export const rowNamed = (opened: Opened, name: string) =>
  timelineRows(opened).find(
    (row) => row.querySelector(".dbb-tl-name")?.textContent === name,
  ) as HTMLElement;

export const namesWidth = (opened: Opened) =>
  shadow(opened).querySelector(".dbb-tl-axis .dbb-tl-label")?.getBoundingClientRect().width ?? 0;

export const settled = (opened: Opened) =>
  new Promise<void>((resolve) =>
    opened.window.requestAnimationFrame(() => opened.window.requestAnimationFrame(() => resolve())),
  );

export async function showTimeline(
  live: boolean,
  record: string,
  saved: Record<string, unknown> = {},
) {
  const opening = live ? open : openToMeasure;
  const opened = await opening({ record }, true, {
    view: "open",
    tab: "timeline",
    height: 600,
    ...saved,
  });
  await expect.poll(() => timelineRows(opened).length, { timeout: 8000 }).toBeGreaterThan(2);
  await settled(opened);
  return opened;
}
