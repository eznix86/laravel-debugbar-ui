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
  const callbacks = useRef({ onHover, onPick });
  callbacks.current = { onHover, onPick };

  useLayoutEffect(() => {
    if (!active) return;
    const swallow = (event: Event) => {
      if (!(event.target instanceof Element) || insideBar(event, host)) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (event.type === "click") callbacks.current.onPick(event.target);
    };
    const hover = (event: Event) => {
      const target = event.target;
      callbacks.current.onHover(
        target instanceof Element && !insideBar(event, host) ? target : null,
      );
    };
    document.documentElement.classList.add("dbb-picking");
    for (const type of swallowed) window.addEventListener(type, swallow, true);
    window.addEventListener("pointermove", hover, true);
    return () => {
      document.documentElement.classList.remove("dbb-picking");
      for (const type of swallowed) window.removeEventListener(type, swallow, true);
      window.removeEventListener("pointermove", hover, true);
    };
  }, [active, host]);
}
