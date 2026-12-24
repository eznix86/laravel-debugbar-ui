import type { Ref } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { Badge } from "~/ui/badge.tsx";
import { classes } from "~/ui/classes.ts";
import { useControlled } from "~/ui/use-controlled.ts";

export type TabItem = {
  id: string;
  label: string;
  short?: string;
  count?: number | null;
  alert?: boolean;
};

type Props = {
  tabs: TabItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string) => void;
  class?: string;
  barRef?: Ref<HTMLDivElement>;
  placeKey?: unknown;
};

const moves: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

function Tab({
  tab,
  current,
  onSelect,
}: {
  tab: TabItem;
  current: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      class={classes("dbb-tab", current && "is-active", tab.alert && "is-alert")}
      data-current={current ? "true" : undefined}
      onClick={() => onSelect(tab.id)}
    >
      <span class="dbb-tab-long">{tab.label}</span>
      <span class="dbb-tab-short" aria-hidden="true">
        {tab.short ?? tab.label}
      </span>
      {tab.count ? <Badge>{tab.count}</Badge> : null}
    </button>
  );
}

export function TabBar({
  tabs,
  value,
  defaultValue = null,
  onValueChange,
  class: className,
  barRef,
  placeKey,
}: Props) {
  const [current, select] = useControlled<string | null>(value, defaultValue, (next) => {
    if (next !== null) onValueChange?.(next);
  });
  const own = useRef<HTMLDivElement>(null);
  const [clip, setClip] = useState({ start: false, end: false });

  const measure = () => {
    const strip = own.current;
    if (!strip) return;
    const hidden = strip.scrollWidth - strip.clientWidth;
    const next = { start: strip.scrollLeft > 1, end: strip.scrollLeft < hidden - 1 };
    setClip((before) => (before.start === next.start && before.end === next.end ? before : next));
  };

  useLayoutEffect(() => {
    const strip = own.current;
    const active = strip?.querySelector<HTMLElement>("[data-current]");
    if (strip && active) {
      strip.scrollLeft = Math.max(
        0,
        active.offsetLeft + active.offsetWidth - strip.clientWidth + 32,
      );
    }
  }, [current, tabs.length, placeKey]);

  useLayoutEffect(measure);

  useEffect(() => {
    const strip = own.current;
    if (!strip) return;
    const wheel = (event: WheelEvent) => {
      if (strip.scrollWidth <= strip.clientWidth || Math.abs(event.deltaX) > Math.abs(event.deltaY))
        return;
      strip.scrollLeft += event.deltaY;
      event.preventDefault();
    };
    strip.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("resize", measure);
    return () => {
      strip.removeEventListener("wheel", wheel);
      window.removeEventListener("resize", measure);
    };
  }, []);

  const keys = (event: KeyboardEvent) => {
    const buttons = [...(own.current?.querySelectorAll<HTMLElement>(".dbb-tab") ?? [])];
    const index = buttons.indexOf(event.target as HTMLElement);
    if (index < 0) return;
    const target =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? buttons.length - 1
          : event.key in moves
            ? (index + moves[event.key] + buttons.length) % buttons.length
            : null;
    if (target === null) return;
    event.preventDefault();
    buttons[target].focus();
  };

  return (
    <div
      data-dbb-tab-bar
      ref={(node: HTMLDivElement | null) => {
        own.current = node;
        if (typeof barRef === "function") barRef(node);
        else if (barRef) barRef.current = node;
      }}
      class={classes(className, clip.end && "is-clipped-end", clip.start && "is-clipped-start")}
      onKeyDown={keys}
      onScroll={measure}
    >
      {tabs.map((tab) => (
        <Tab key={tab.id} tab={tab} current={tab.id === current} onSelect={select} />
      ))}
    </div>
  );
}
