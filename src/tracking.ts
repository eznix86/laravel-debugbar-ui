import { readJson, type Api } from "~/api.ts";
import type { Boot } from "~/boot.ts";
import type { Store } from "~/store/create-store.ts";
import type { DebugRecord, MissingRecord } from "~/types/record.ts";

const unreadable: MissingRecord = { missing: 0 };

async function fetchRecord(api: Api, id: number): Promise<DebugRecord | MissingRecord> {
  try {
    const response = await api.record(id);
    if (!response.ok) return { missing: response.status };
    const body = await readJson(response);
    return body && typeof body === "object" ? (body as DebugRecord) : { ...unreadable };
  } catch {
    return { ...unreadable };
  }
}

export type Track = (id: number, force?: boolean) => Promise<void>;

export function createTracker(store: Store, api: Api): Track {
  return async (id, force = false) => {
    const { state } = store;
    if (!id || state.records.has(id)) return;
    state.records.set(id, null);
    state.order.push(id);
    state.order.sort((a, b) => a - b);
    if (state.selected === null || state.autoShow || force) state.selected = id;
    store.notify();

    state.records.set(id, await fetchRecord(api, id));
    const tracked = state.records.get(id);
    if (tracked && "inertia_component" in tracked && tracked.inertia_component && id > state.page) {
      state.page = id;
    }
    store.notify();
  };
}

type Target = Pick<typeof globalThis, "fetch" | "XMLHttpRequest">;

export function watchRequests(track: Track, win: Target = globalThis): void {
  const original = win.fetch.bind(win);
  win.fetch = async (...args) => {
    const response = await original(...args);
    void track(Number(response.headers.get("x-debugbar-id")));
    return response;
  };

  const open = Reflect.get(win.XMLHttpRequest.prototype, "open") as XMLHttpRequest["open"];
  win.XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: [string, string]) {
    this.addEventListener(
      "load",
      () => void track(Number(this.getResponseHeader("x-debugbar-id"))),
    );
    return open.apply(this, args as never);
  };
}

const pageVisible = () => document.visibilityState === "visible";

export function createPoller(
  store: Store,
  api: Api,
  boot: Boot,
  track: Track,
  visible: () => boolean = pageVisible,
) {
  return async () => {
    if (!store.state.poll || !visible()) return;
    const response = await api.history();
    if (!response?.ok) return;
    const body = await readJson(response);
    if (!Array.isArray(body)) return;
    const summaries = body as { id: number }[];
    const newest = Math.max(boot.id ?? 0, ...store.state.order);
    const fresh = summaries.filter((summary) => summary.id > newest).sort((a, b) => a.id - b.id);
    for (const { id } of fresh) void track(id);
  };
}

export const pollEvery = 2000;
