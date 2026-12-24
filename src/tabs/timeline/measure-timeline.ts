import { dropOrder, edgeFits, placeTime, type Place } from "~/tabs/timeline/placement.ts";

type RowParts = {
  key: string;
  label: HTMLElement;
  track: HTMLElement;
  bar: HTMLElement;
  time: HTMLElement;
  left: HTMLElement;
  right: HTMLElement;
};

const find = <T extends HTMLElement>(row: Element, selector: string) =>
  row.querySelector<T>(selector);

function partsOf(row: HTMLElement): RowParts | null {
  const label = find(row, ".dbb-tl-label");
  const track = find(row, ".dbb-tl-track");
  const bar = find(row, ".dbb-tl-bar");
  const time = find(row, ".dbb-tl-time");
  const left = find(row, ".dbb-tl-edge.is-left");
  const right = find(row, ".dbb-tl-edge.is-right");
  if (!label || !track || !bar || !time || !left || !right) return null;
  return { key: row.dataset.row ?? "", label, track, bar, time, left, right };
}

function fitLabel(label: HTMLElement, time: HTMLElement): void {
  const dropped: string[] = [];
  for (const step of dropOrder) {
    if (time.getBoundingClientRect().right <= label.getBoundingClientRect().right + 0.5) return;
    dropped.push(step);
    label.dataset.drop = dropped.join(" ");
  }
}

export function placementOf(scroller: HTMLElement): { keys: Set<string>; apply: () => void } {
  const rows = [...scroller.querySelectorAll<HTMLElement>(".dbb-tl-row[data-tip]")]
    .map(partsOf)
    .filter((parts): parts is RowParts => parts !== null);
  for (const { label } of rows) label.dataset.drop = "";
  const names = (scroller.querySelector(".dbb-tl-label") as HTMLElement).getBoundingClientRect()
    .right;
  const edge = scroller.getBoundingClientRect().right;
  const places: Place[] = rows.map(({ track, bar, time }) =>
    placeTime({
      box: bar.getBoundingClientRect(),
      space: track.getBoundingClientRect(),
      names,
      edge,
      width: time.getBoundingClientRect().width,
    }),
  );
  const keys = new Set(
    rows.filter((_, index) => places[index].side === "name").map((row) => row.key),
  );

  const apply = () => {
    rows.forEach(({ time, left, right }, index) => {
      const place = places[index];
      time.dataset.side = place.side;
      time.style.left = "left" in place ? `${place.left}px` : "";
      left.hidden = place.side !== "before";
      right.hidden = place.side !== "after";
    });
    rows.forEach(({ label, time }, index) => {
      if (places[index].side === "name") fitLabel(label, time);
    });
    rows.forEach(({ track, left, right }) => {
      const space = track.getBoundingClientRect();
      for (const mark of [left, right]) {
        if (!mark.hidden && !edgeFits(space, names, edge, mark.offsetWidth)) mark.hidden = true;
      }
    });
  };
  return { keys, apply };
}

export function shiftTicks(axis: HTMLElement): void {
  const marks = [...axis.children] as HTMLElement[];
  for (const mark of marks) mark.style.translate = "";
  const right = axis.getBoundingClientRect().right;
  for (const mark of marks) {
    if (mark.getBoundingClientRect().right > right + 0.5) mark.style.translate = "-100% 0";
  }
}
