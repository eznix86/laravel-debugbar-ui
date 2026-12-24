import { readJson, type Api } from "~/api.ts";
import { historyItems, moveActive, type Step } from "~/layouts/request-picker/history-items.ts";
import { historyParams, pageSize } from "~/layouts/request-picker/history-params.ts";
import type { Store } from "~/store/create-store.ts";
import type { History } from "~/store/state.ts";
import type { Track } from "~/tracking.ts";

type Options = { store: Store; api: Api; track: Track; pathname?: () => string };

export const searchDelay = 200;
export const confirmDelay = 3000;

export function createHistory({ store, api, track, pathname = () => location.pathname }: Options) {
  const { state } = store;
  let token = 0;
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;

  const update = (changes: Partial<History>) => {
    state.history = { ...state.history, ...changes };
  };
  const ids = () => historyItems(state).map((item) => item.id);

  async function load(append = false) {
    const current = ++token;
    const offset = append ? state.history.items.length : 0;
    update({ loading: true, ...(append ? {} : { error: null }) });
    store.notify();

    const { method, ip, here } = state.history;
    const filter = { method, ip, here, query: state.menuQuery, pathname: pathname() };
    const response = await api.history(historyParams(filter, offset));
    const body = response?.ok ? await readJson(response) : null;
    if (current !== token) return;

    if (response?.status === 403) update({ loading: false, error: "forbidden" });
    else if (!Array.isArray(body)) update({ loading: false, error: "failed" });
    else {
      const items = body as { id: number }[];
      update({
        loading: false,
        items: append ? [...state.history.items, ...items] : items,
        more: items.length === pageSize,
      });
      if (!ids().includes(state.active as number)) state.active = ids()[0] ?? null;
    }
    store.notify();
  }

  const search = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => void load(false), searchDelay);
  };

  const close = () => {
    state.menu = false;
    store.notify();
  };

  return {
    ids,
    load,
    close,
    open() {
      state.menu = true;
      state.menuQuery = "";
      state.active = state.selected;
      return load(false);
    },
    choose(id: number): Promise<void> | void {
      close();
      if (!state.records.has(id)) return track(id, true);
      state.selected = id;
      store.notify();
    },
    move(step: Step) {
      state.active = moveActive(ids(), state.active, step);
      store.notify();
    },
    setQuery(query: string) {
      state.menuQuery = query;
      store.notify();
      search();
    },
    setIp(ip: string) {
      update({ ip });
      store.notify();
      search();
    },
    setMethod(method: string) {
      update({ method });
      return load(false);
    },
    toggleHere() {
      update({ here: !state.history.here });
      return load(false);
    },
    async clear() {
      if (!state.history.confirmClear) {
        update({ confirmClear: true });
        store.notify();
        confirmTimer = setTimeout(() => {
          if (!state.history.confirmClear) return;
          update({ confirmClear: false });
          store.notify();
        }, confirmDelay);
        return;
      }
      clearTimeout(confirmTimer);
      update({ confirmClear: false });
      const response = await api.clearHistory();
      if (response?.status === 403) update({ error: "forbidden" });
      if (response?.ok) {
        for (const id of state.order) if (id !== state.selected) state.records.delete(id);
        state.order = state.order.filter((id) => id === state.selected);
        update({ items: [], more: false });
      }
      store.notify();
    },
  };
}

export type RequestHistory = ReturnType<typeof createHistory>;
