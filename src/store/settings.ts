export const storageKey = "laravel-debugbar";

export const views = ["minimized", "collapsed", "open"] as const;
export const themes = ["system", "light", "dark"] as const;
export const docks = ["bottom", "left", "right"] as const;
export const zooms = [1, 2, 4, 8] as const;
export const editors = {
  vscode: "VS Code",
  cursor: "Cursor",
  phpstorm: "PhpStorm",
  zed: "Zed",
  sublime: "Sublime Text",
  none: "None",
} as const;

export type View = (typeof views)[number];
export type Theme = (typeof themes)[number];
export type Dock = (typeof docks)[number];
export type Zoom = (typeof zooms)[number];
export type EditorName = keyof typeof editors;
export type Corners = { bottom: "left" | "right"; left: "top" | "bottom"; right: "top" | "bottom" };

export type Settings = {
  view: View;
  tab: string;
  height: number;
  theme: Theme;
  icon: Corners;
  dock: Dock;
  width: number;
  editor: EditorName | null;
  hideEmpty: boolean;
  fullscreen: boolean;
  autoShow: boolean;
  poll: boolean;
  sortQueries: "time" | "duration";
  formatSql: boolean;
  zoom: Zoom;
  timelineNames: number | null;
};

export const settingKeys = [
  "view",
  "tab",
  "height",
  "theme",
  "icon",
  "dock",
  "width",
  "editor",
  "hideEmpty",
  "fullscreen",
  "autoShow",
  "poll",
  "sortQueries",
  "formatSql",
  "zoom",
  "timelineNames",
] as const satisfies readonly (keyof Settings)[];

export function defaultSettings(): Settings {
  return {
    view: "collapsed",
    tab: "request",
    height: 300,
    theme: "system",
    icon: { bottom: "right", left: "bottom", right: "bottom" },
    dock: "bottom",
    width: 440,
    editor: null,
    hideEmpty: false,
    fullscreen: false,
    autoShow: true,
    poll: false,
    sortQueries: "time",
    formatSql: false,
    zoom: 1,
    timelineNames: null,
  };
}

type Saved = Record<string, unknown> & { icon?: Record<string, unknown> };

const oneOf = <T extends string | number>(list: readonly T[], value: unknown): value is T =>
  list.includes(value as T);

const number = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

export function parseSettings(text: string | null): Settings {
  let saved: Saved = {};
  try {
    const parsed: unknown = JSON.parse(text || "{}");
    if (parsed !== null && typeof parsed === "object") saved = parsed as Saved;
  } catch {
    saved = {};
  }
  const base = defaultSettings();
  return {
    view: oneOf(views, saved.view) ? saved.view : saved.open ? "open" : "collapsed",
    tab: typeof saved.tab === "string" ? saved.tab : base.tab,
    height: number(saved.height, base.height),
    theme: oneOf(themes, saved.theme) ? saved.theme : base.theme,
    icon: {
      bottom: saved.icon?.bottom === "left" || saved.side === "left" ? "left" : "right",
      left: saved.icon?.left === "top" ? "top" : "bottom",
      right: saved.icon?.right === "top" ? "top" : "bottom",
    },
    dock: oneOf(docks, saved.dock) ? saved.dock : base.dock,
    width: number(saved.width, base.width),
    editor:
      typeof saved.editor === "string" && saved.editor in editors
        ? (saved.editor as EditorName)
        : null,
    hideEmpty: saved.hideEmpty === true,
    fullscreen: saved.fullscreen === true,
    autoShow: saved.autoShow !== false,
    poll: saved.poll === true,
    sortQueries: saved.sortQueries === "duration" ? "duration" : "time",
    formatSql: saved.formatSql === true,
    zoom: oneOf(zooms, saved.zoom) ? saved.zoom : base.zoom,
    timelineNames:
      typeof saved.timelineNames === "number" && Number.isFinite(saved.timelineNames)
        ? saved.timelineNames
        : null,
  };
}

export function serializeSettings(settings: Settings): string {
  return JSON.stringify(Object.fromEntries(settingKeys.map((key) => [key, settings[key]])));
}
