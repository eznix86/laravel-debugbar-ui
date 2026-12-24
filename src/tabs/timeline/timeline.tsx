import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { timelineKinds } from "~/tabs/kinds.ts";
import { createExternal, useExternal } from "~/tabs/timeline/external.ts";
import {
  buildTree,
  flattenTree,
  repeatedLabels,
  selfTime,
  slowestOf,
} from "~/tabs/timeline/tree.ts";
import { requestItem, timelineItems } from "~/tabs/timeline/build-items.ts";
import { clampNames, zoomedScroll } from "~/tabs/timeline/layout-math.ts";
import { NamesHandle } from "~/tabs/timeline/names-handle.tsx";
import { Repeats } from "~/tabs/timeline/repeats.tsx";
import { TimelineHead } from "~/tabs/timeline/timeline-head.tsx";
import { TimelineRow } from "~/tabs/timeline/timeline-row.tsx";
import { TimelineTip, type TipTarget } from "~/tabs/timeline/timeline-tip.tsx";
import { namesWidth, useTimelineLayout } from "~/tabs/timeline/use-timeline-layout.ts";
import type { Zoom } from "~/store/settings.ts";
import type { DebugRecord } from "~/types/record.ts";
import { useBar, useStore } from "~/use-store.ts";

export function TimelineTab({ record }: { record: DebugRecord }) {
  const { store, features } = useBar();
  const withQueries = features.active("timeline_queries");
  const id = useStore((state) => state.selected);
  const zoom = useStore((state) => state.zoom);
  const saved = useStore((state) => state.timelineNames);
  const closed = useStore((state) => [...state.timelineClosed].join("\u0000"));
  const selectedRow = useStore((state) => state.timelineRow);
  const frame = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const pending = useRef<{ scrollLeft: number; visible: number; width: number } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const inLabel = useMemo(() => createExternal<ReadonlySet<string>>(new Set()), []);
  const tip = useMemo(() => createExternal<TipTarget | null>(null), []);

  const model = useMemo(() => {
    const items = timelineItems(record, withQueries);
    const request = requestItem(record);
    const tree = buildTree(request, items);
    const total = Math.max(record.duration_ms, 0.001);
    return {
      items,
      tree,
      total,
      slowest: slowestOf(items),
      kinds: Object.keys(timelineKinds).filter((kind) => items.some((item) => item.kind === kind)),
      repeats: repeatedLabels(items),
    };
  }, [record, withQueries]);

  const flat = useMemo(
    () => flattenTree(model.tree, id, store.state.timelineClosed),
    [model, id, closed, store],
  );
  const byKey = useMemo(() => new Map(flat.map((row) => [row.key, row])), [flat]);
  const rows = useMemo(
    () =>
      flat.map((row) => (
        <TimelineRow
          key={row.key}
          row={row}
          total={model.total}
          slowest={row.node.item === model.slowest}
          inLabel={inLabel}
        />
      )),
    [flat, model, inLabel],
  );

  useExternal(inLabel, (keys) => keys);
  const names = dragging ?? saved;
  const held = useRef<number | null>(null);
  const holdTimeline = () => {
    held.current = scroller.current && trackStart(scroller.current);
  };

  useLayoutEffect(() => {
    const target = scroller.current;
    if (target && held.current !== null) target.scrollLeft += trackStart(target) - held.current;
    held.current = null;
  }, [names]);

  const { axis, handle } = useTimelineLayout(scroller, model.total, inLabel);

  useLayoutEffect(() => {
    const target = scroller.current;
    const { timelineScroll } = store.state;
    if (target && timelineScroll?.id === id) target.scrollLeft = timelineScroll.left;
  }, [id, store]);

  useLayoutEffect(() => {
    const target = scroller.current;
    const before = pending.current;
    pending.current = null;
    if (!target || !before) return;
    const after = visibleTrack(target);
    target.scrollLeft = zoomedScroll(before, after);
    store.rememberTimelineScroll(id, target.scrollLeft);
  }, [zoom]);

  const zoomTo = (next: Zoom) => {
    const target = scroller.current;
    if (target) pending.current = { scrollLeft: target.scrollLeft, ...visibleTrack(target) };
    store.setZoom(next);
  };

  const style = `--dbb-tl-zoom:${zoom};--dbb-tl-tick:${axis.step}%;${names ? `--dbb-tl-drag:${names}px;` : ""}`;

  const hideTip = () => tip.set(null);
  const showTip = (row: Element | null) => {
    const found = row ? byKey.get((row as HTMLElement).dataset.row ?? "") : undefined;
    if (!row || !found) return hideTip();
    const { item, children } = found.node;
    tip.set({ row, item, self: selfTime(item, children) });
  };
  const showing = useRef(showTip);
  showing.current = showTip;

  useEffect(() => {
    const target = frame.current;
    if (!target) return;
    const focused = (event: Event) => {
      const row = (event.target as Element).closest("[data-tip]");
      if (row && event.target === row) showing.current(row);
    };
    const blurred = () => tip.set(null);
    target.addEventListener("focusin", focused);
    target.addEventListener("focusout", blurred);
    return () => {
      target.removeEventListener("focusin", focused);
      target.removeEventListener("focusout", blurred);
    };
  }, [tip]);

  useEffect(() => {
    const body = frame.current?.closest(".dbb-body");
    const hide = () => tip.set(null);
    body?.addEventListener("scroll", hide);
    return () => body?.removeEventListener("scroll", hide);
  }, [tip]);

  useLayoutEffect(() => {
    const root = frame.current?.getRootNode();
    if (selectedRow === null || !root) return;
    const escape = (event: Event) => {
      if ((event as KeyboardEvent).key === "Escape") store.selectTimelineRow(null);
    };
    root.addEventListener("keydown", escape);
    return () => root.removeEventListener("keydown", escape);
  }, [selectedRow, store]);

  return (
    <>
      <div
        class="dbb-timeline"
        ref={frame}
        onPointerOver={(event) => showTip((event.target as Element).closest("[data-tip]"))}
        onPointerLeave={hideTip}
      >
        <TimelineHead kinds={model.kinds} queriesHere={withQueries} zoom={zoom} onZoom={zoomTo} />
        <Repeats repeats={model.repeats} total={model.total} />
        <div
          class="dbb-tl-scroll"
          ref={scroller}
          style={style}
          onScroll={(event) => {
            store.rememberTimelineScroll(id, event.currentTarget.scrollLeft);
            hideTip();
          }}
          onClick={(event) => {
            const target = event.target as Element;
            const row = target.closest<HTMLElement>(".dbb-tl-row[data-row]");
            const key = row?.dataset.row;
            if (!key) return;
            const toggle = target.closest("button");
            if (toggle) return store.toggleTimelineNode(key);
            store.selectTimelineRow(store.state.timelineRow === key ? null : key);
          }}
          onKeyDown={(event) => {
            const target = event.target as HTMLElement;
            if (event.key === "Enter" && target.matches(".dbb-tl-row[data-row]")) {
              store.selectTimelineRow(target.dataset.row ?? null);
            }
          }}
        >
          <NamesHandle
            measure={handle}
            width={() => namesWidth(scroller.current)}
            onDrag={(width) => {
              holdTimeline();
              setDragging(clampNames(width, handle));
            }}
            onCommit={(width) => {
              holdTimeline();
              setDragging(null);
              store.setTimelineNames(clampNames(width, handle));
            }}
            onReset={() => {
              holdTimeline();
              setDragging(null);
              store.setTimelineNames(null);
            }}
          />
          <div class="dbb-tl-row dbb-tl-axis">
            <span class="dbb-tl-label">
              <span>Span</span>
              <span class="dbb-tl-count">{`${model.items.length + 1} rows`}</span>
            </span>
            <div class="dbb-tl-track" aria-hidden="true">
              {axis.ticks.map((tick, index) => (
                <span key={index} style={`left:${tick.at}%`}>
                  {tick.label}
                </span>
              ))}
            </div>
            <div class="dbb-tl-percent" />
          </div>
          {rows}
        </div>
        {!model.items.length && <p class="dbb-empty">No measures or timed activity.</p>}
      </div>
      <TimelineTip source={tip} />
    </>
  );
}

const trackOf = (scroller: HTMLElement) =>
  (scroller.querySelector(".dbb-tl-track") as HTMLElement).getBoundingClientRect();

const trackStart = (scroller: HTMLElement): number =>
  trackOf(scroller).left - scroller.getBoundingClientRect().left + scroller.scrollLeft;

function visibleTrack(scroller: HTMLElement) {
  const { width } = trackOf(scroller);
  return { width, visible: Math.min(width, scroller.clientWidth - trackStart(scroller)) };
}
