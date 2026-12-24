import type { State } from "~/store/state.ts";

const docks = ["bottom", "left", "right"] as const;

export function reserveSpace(root: HTMLElement, state: State): void {
  const covered = state.view === "minimized" || (state.view === "open" && state.fullscreen);
  const size = covered ? 0 : state.dock === "bottom" ? root.offsetHeight : root.offsetWidth;
  const padded = [document.body, document.querySelector<HTMLElement>(".laravel-error")].filter(
    (element): element is HTMLElement => element !== null,
  );
  for (const edge of docks) {
    const property = `padding${edge[0].toUpperCase() + edge.slice(1)}` as
      | "paddingBottom"
      | "paddingLeft"
      | "paddingRight";
    const padding = edge === state.dock && size ? `${size}px` : "";
    for (const element of padded) element.style[property] = padding;
  }
}
