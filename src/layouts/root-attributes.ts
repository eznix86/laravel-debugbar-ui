import type { Store } from "~/store/create-store.ts";
import { clampWidth } from "~/layouts/size.ts";

const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");

export function modeOf(theme: "system" | "light" | "dark"): "light" | "dark" {
  return theme === "system" ? (prefersDark.matches ? "dark" : "light") : theme;
}

export function watchSystemTheme(store: Store): void {
  prefersDark.addEventListener("change", () => store.state.theme === "system" && store.notify());
}

export function bindRoot(root: HTMLElement, store: Store): () => void {
  const apply = () => {
    const { view, dock, icon, compact, fullscreen, theme, width } = store.state;
    const corner = dock === "bottom" ? `bottom-${icon.bottom}` : `${icon[dock]}-${dock}`;
    root.className = [
      `is-${view}`,
      `is-${corner}`,
      `is-dock-${dock}`,
      compact && dock === "bottom" ? "is-compact" : "",
      view === "open" && fullscreen ? "is-fullscreen" : "",
    ]
      .filter(Boolean)
      .join(" ");
    root.dataset.mode = modeOf(theme);
    root.style.width =
      dock !== "bottom" && view === "open" && !fullscreen ? `${clampWidth(width)}px` : "";
  };
  apply();
  return store.subscribe(apply);
}
