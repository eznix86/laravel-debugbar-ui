import { useLayoutEffect, useRef } from "preact/hooks";

const swallowed = ["pointerdown", "mousedown", "pointerup", "mouseup", "click"] as const;

type Options = {
  active: boolean;
  host: Element | null;
  onHover: (element: Element | null) => void;
  onPick: (element: Element) => void;
};

const insideBar = (event: Event, host: Element | null) =>
  host !== null && event.composedPath().includes(host);

export function usePicking({ active, host, onHover, onPick }: Options): void {
  const latest = useRef({ active, onHover, onPick });
  latest.current = { active, onHover, onPick };

  useLayoutEffect(() => {
    const swallow = (event: Event) => {
      if (!latest.current.active) return;
      if (!(event.target instanceof Element) || insideBar(event, host)) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (event.type === "click") latest.current.onPick(event.target);
    };
    const hover = (event: Event) => {
      if (!latest.current.active) return;
      const target = event.target;
      latest.current.onHover(target instanceof Element && !insideBar(event, host) ? target : null);
    };
    for (const type of swallowed) window.addEventListener(type, swallow, true);
    window.addEventListener("pointermove", hover, true);
    return () => {
      for (const type of swallowed) window.removeEventListener(type, swallow, true);
      window.removeEventListener("pointermove", hover, true);
    };
  }, [host]);

  useLayoutEffect(() => {
    if (!active) return;
    document.documentElement.classList.add("dbb-picking");
    return () => document.documentElement.classList.remove("dbb-picking");
  }, [active]);
}
