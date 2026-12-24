import { useEffect, useLayoutEffect, useReducer } from "preact/hooks";
import type { Annotations } from "~/annotations/create-annotations.ts";

const refreshEvery = 3000;
const replaceEvery = 1000;

export function useRefreshEvents(annotations: Annotations, pending: boolean): () => void {
  const [, bump] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    const refresh = () => document.visibilityState === "visible" && void annotations.load();
    const navigated = () =>
      requestAnimationFrame(() => {
        void annotations.load();
        bump(0);
      });
    window.addEventListener("popstate", navigated);
    document.addEventListener("inertia:finish", navigated);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("popstate", navigated);
      document.removeEventListener("inertia:finish", navigated);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [annotations]);

  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(
      () => document.visibilityState === "visible" && void annotations.load(),
      refreshEvery,
    );
    return () => clearInterval(timer);
  }, [annotations, pending]);

  return () => bump(0);
}

export function usePlacementEvents(needed: boolean, place: () => void): void {
  useEffect(() => {
    if (!needed) return;
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    const timer = setInterval(
      () => document.visibilityState === "visible" && place(),
      replaceEvery,
    );
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
    };
  }, [needed]);
}

export function useEscape(active: boolean, onEscape: () => void): void {
  useLayoutEffect(() => {
    if (!active) return;
    const handle = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onEscape();
      event.stopPropagation();
    };
    window.addEventListener("keydown", handle, true);
    return () => window.removeEventListener("keydown", handle, true);
  }, [active, onEscape]);
}
