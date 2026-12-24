import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { namesMax } from "~/tabs/timeline/layout-math.ts";
import { placementOf, shiftTicks } from "~/tabs/timeline/measure-timeline.ts";
import { axisTicks, type Axis } from "~/tabs/timeline/ticks.ts";
import type { External } from "~/tabs/timeline/external.ts";
import type { HandleMeasure } from "~/tabs/timeline/names-handle.tsx";

const sameAxis = (a: Axis, b: Axis): boolean =>
  a.step === b.step && a.ticks.length === b.ticks.length;

const sameSet = (a: ReadonlySet<string>, b: ReadonlySet<string>): boolean =>
  a.size === b.size && [...a].every((key) => b.has(key));

const sameHandle = (a: HandleMeasure, b: HandleMeasure): boolean =>
  a.height === b.height && a.now === b.now && a.max === b.max;

export const namesWidth = (scroller: HTMLElement | null): number =>
  scroller?.querySelector(".dbb-tl-axis .dbb-tl-label")?.getBoundingClientRect().width ?? 160;

export function useTimelineLayout(
  scroller: { current: HTMLDivElement | null },
  total: number,
  inLabel: External<ReadonlySet<string>>,
) {
  const [axis, setAxis] = useState<Axis>({ ticks: [], step: 25 });
  const [handle, setHandle] = useState<HandleMeasure>({ height: 0, now: 160, max: 160 });
  const place = useRef(() => {});

  place.current = () => {
    const target = scroller.current;
    const axisTrack = target?.querySelector<HTMLElement>(".dbb-tl-axis .dbb-tl-track");
    if (!target || !axisTrack) return;
    const width = axisTrack.getBoundingClientRect().width;
    if (width) {
      const next = axisTicks(total, width);
      if (!sameAxis(axis, next)) setAxis(next);
      shiftTicks(axisTrack);
    }
    const placement = placementOf(target);
    if (!sameSet(inLabel.get(), placement.keys)) {
      inLabel.set(placement.keys);
      return;
    }
    placement.apply();
    const measure = {
      height: target.scrollHeight,
      now: Math.round(namesWidth(target)),
      max: namesMax(target.parentElement?.getBoundingClientRect().width ?? 0),
    };
    if (!sameHandle(handle, measure)) setHandle(measure);
  };

  useLayoutEffect(() => place.current());

  useEffect(() => {
    const target = scroller.current;
    if (!target) return;
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => place.current());
    };
    const observer = new ResizeObserver(() => place.current());
    observer.observe(target);
    target.addEventListener("scroll", later);
    document.fonts.addEventListener("loadingdone", later);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      target.removeEventListener("scroll", later);
      document.fonts.removeEventListener("loadingdone", later);
    };
  }, [scroller]);

  return { axis, handle };
}
