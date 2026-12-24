import type { DebugRecord, MissingRecord } from "~/types/record.ts";
import type { Explained, QueryRows } from "~/api.ts";
import type { Settings } from "~/store/settings.ts";
import type { Annotation, PopupState } from "~/types/annotation.ts";

export type History = {
  items: { id: number }[];
  loading: boolean;
  error: string | null;
  offset: number;
  more: boolean;
  method: string;
  ip: string;
  here: boolean;
  confirmClear: boolean;
};

export type Loadable<T> = { loading: true } | T;

export type ExplainState = Loadable<Explained>;

export type RowsState = Loadable<QueryRows>;

export type Runtime = {
  timelineRow: string | null;
  timelineClosed: Set<string>;
  timelineScroll: { id: number | null; left: number } | null;
  onlyDuplicates: boolean;
  connection: string;
  menuQuery: string;
  history: History;
  compact: boolean;
  compactAt: number;
  longMessages: Set<string>;
  collapsed: Set<string>;
  results: Map<string, RowsState>;
  forgotten: Map<string, unknown>;
  logs: { file: string; lines: string[] } | null;
  config: { lines: string[] } | null;
  settings: boolean;
  filter: { q: string; level: string };
  explains: Map<string, ExplainState>;
  openGroups: Set<string>;
  expanded: Set<string>;
  records: Map<number, DebugRecord | MissingRecord | null>;
  order: number[];
  selected: number | null;
  menu: boolean;
  active: number | null;
  annotations: Annotation[];
  picking: boolean;
  popup: PopupState | null;
  page: number;
  revision: number;
};

export type State = Settings & Runtime;

export function createRuntime(page: number): Runtime {
  return {
    timelineRow: null,
    timelineClosed: new Set(),
    timelineScroll: null,
    onlyDuplicates: false,
    connection: "",
    menuQuery: "",
    history: {
      items: [],
      loading: false,
      error: null,
      offset: 0,
      more: false,
      method: "",
      ip: "",
      here: false,
      confirmClear: false,
    },
    compact: false,
    compactAt: 0,
    longMessages: new Set(),
    collapsed: new Set(),
    results: new Map(),
    forgotten: new Map(),
    logs: null,
    config: null,
    settings: false,
    filter: { q: "", level: "" },
    explains: new Map(),
    openGroups: new Set(),
    expanded: new Set(["props"]),
    records: new Map(),
    order: [],
    selected: null,
    menu: false,
    active: null,
    annotations: [],
    picking: false,
    popup: null,
    page,
    revision: 0,
  };
}

export function selectedRecord(state: State): DebugRecord | null {
  const stored = state.selected === null ? null : state.records.get(state.selected);
  return stored && !("missing" in stored) ? stored : null;
}
