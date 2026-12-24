import {
  defaultSettings,
  parseSettings,
  serializeSettings,
  storageKey,
  type Dock,
  type EditorName,
  type Theme,
  type View,
  type Zoom,
} from "~/store/settings.ts";
import { createRuntime, type ExplainState, type RowsState, type State } from "~/store/state.ts";

export type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;

export type StoreOptions = { storage: Storage; page?: number };

type BooleanSetting = "hideEmpty" | "fullscreen" | "autoShow" | "poll";

export function createStore({ storage, page = 0 }: StoreOptions) {
  const state: State = { ...parseSettings(storage.getItem(storageKey)), ...createRuntime(page) };
  const listeners = new Set<() => void>();

  const emit = () => listeners.forEach((listener) => listener());
  const save = () => storage.setItem(storageKey, serializeSettings(state));
  const notify = () => {
    state.revision += 1;
    emit();
  };
  const commit = () => {
    save();
    notify();
  };

  return {
    state,
    save,
    notify,
    commit,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    reset() {
      storage.removeItem(storageKey);
      const { view } = state;
      Object.assign(state, defaultSettings(), { view });
      commit();
    },
    setView(view: View) {
      state.view = view;
      commit();
    },
    selectTab(id: string) {
      state.view =
        state.view === "open" && !state.settings && state.tab === id ? "collapsed" : "open";
      state.tab = id;
      state.settings = false;
      commit();
    },
    toggleSettings() {
      state.settings = !(state.settings && state.view === "open");
      state.view = "open";
      commit();
    },
    toggleFullscreen() {
      state.fullscreen = !(state.fullscreen && state.view === "open");
      state.view = "open";
      commit();
    },
    setTheme(theme: Theme) {
      state.theme = theme;
      commit();
    },
    setDock(dock: Dock) {
      state.dock = dock;
      commit();
    },
    setEditor(editor: EditorName | null) {
      state.editor = editor;
      commit();
    },
    setFlag(name: BooleanSetting, value: boolean) {
      state[name] = value;
      commit();
    },
    setSort(sort: State["sortQueries"]) {
      state.sortQueries = sort;
      commit();
    },
    setCorner(dock: Dock, corner: string) {
      Object.assign(state.icon, { [dock]: corner });
      save();
      emit();
    },
    setHeight(height: number) {
      state.height = height;
      emit();
    },
    setWidth(width: number) {
      state.width = width;
      emit();
    },
    setCompact(compact: boolean, at: number) {
      state.compact = compact;
      state.compactAt = at;
      emit();
    },
    setFilter(patch: Partial<State["filter"]>) {
      state.filter = { ...state.filter, ...patch };
      emit();
    },
    toggleLongMessage(key: string) {
      state.longMessages[state.longMessages.has(key) ? "delete" : "add"](key);
      emit();
    },
    setForgotten(key: string, result: boolean | string) {
      state.forgotten.set(key, result);
      emit();
    },
    setExplain(key: string, value: ExplainState | null) {
      if (value) state.explains.set(key, value);
      else state.explains.delete(key);
      emit();
    },
    setQueryRows(key: string, value: RowsState | null) {
      if (value) state.results.set(key, value);
      else state.results.delete(key);
      emit();
    },
    toggleGroup(key: string) {
      if (!state.openGroups.delete(key)) state.openGroups.add(key);
      emit();
    },
    setOnlyDuplicates(only: boolean) {
      state.onlyDuplicates = only;
      commit();
    },
    setFormatSql(format: boolean) {
      state.formatSql = format;
      commit();
    },
    setConnection(connection: string) {
      state.connection = connection;
      commit();
    },
    selectTimelineRow(key: string | null) {
      state.timelineRow = key;
      emit();
    },
    toggleTimelineNode(key: string) {
      if (!state.timelineClosed.delete(key)) state.timelineClosed.add(key);
      emit();
    },
    setZoom(zoom: Zoom) {
      state.zoom = zoom;
      commit();
    },
    setTimelineNames(width: number | null) {
      state.timelineNames = width;
      commit();
    },
    rememberTimelineScroll(id: number | null, left: number) {
      state.timelineScroll = { id, left };
    },
    isOpen(path: string) {
      return path.includes(".") ? state.expanded.has(path) : !state.collapsed.has(path);
    },
    setOpen(path: string, open: boolean) {
      if (!path.includes(".")) state.collapsed[open ? "delete" : "add"](path);
      else state.expanded[open ? "add" : "delete"](path);
    },
  };
}

export type Store = ReturnType<typeof createStore>;
