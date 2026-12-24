import type { ComponentChildren } from "preact";
import { createApi, type Api } from "~/api.ts";
import type { Boot } from "~/boot.ts";
import { createFeatures, type SentFeatures } from "~/features.ts";
import { neutral } from "~/languages/neutral.ts";
import { createAnnotations } from "~/annotations/create-annotations.ts";
import { createHistory } from "~/history.ts";
import { createStore, type Storage } from "~/store/create-store.ts";
import type { Track } from "~/tracking.ts";
import type { Annotation } from "~/types/annotation.ts";
import type { ActivityEntry, DebugRecord, Message, Query } from "~/types/record.ts";
import { BarContext } from "~/use-store.ts";

export function memoryStorage(initial: Record<string, string> = {}): Storage {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

export function aRecord(
  activity: ActivityEntry[] = [],
  extra: Partial<DebugRecord> = {},
): DebugRecord {
  return {
    method: "GET",
    uri: "/orders",
    status: 200,
    duration_ms: 12,
    queries: [],
    messages: [],
    activity,
    ...extra,
  };
}

export function aQuery(overrides: Partial<Query> = {}): Query {
  return {
    sql: 'select * from "orders" where "id" = $1',
    bindings: ["7"],
    connection: "postgres",
    explainable: true,
    runnable: true,
    location: "src/db.rs:10",
    start_ms: 1,
    duration_ms: 2,
    duplicate: false,
    slow: false,
    ...overrides,
  };
}

export function aMessage(overrides: Partial<Message> = {}): Message {
  return {
    message: "Order saved",
    level: "INFO",
    target: "app::orders",
    fields: [],
    at_ms: 2,
    ...overrides,
  };
}

export function anEntry(
  kind: string,
  message: string,
  extra: Partial<ActivityEntry> = {},
): ActivityEntry {
  return { kind, message, fields: [], at_ms: 3, duration_ms: null, ...extra };
}

export function aView(
  name: string,
  extra: Partial<ActivityEntry> & { file?: string; params?: string } = {},
): ActivityEntry {
  const { file, params, ...rest } = extra;
  const fields: [string, string][] = [["view", name]];
  if (file) fields.push(["file", file]);
  if (params) fields.push(["params", params]);
  return { kind: "views", message: "View rendered", fields, at_ms: 1, duration_ms: 1, ...rest };
}

type Options = {
  record?: DebugRecord;
  sent?: SentFeatures;
  boot?: Boot;
  storage?: Storage;
  api?: Api;
  track?: Track;
  pathname?: string;
  host?: Element | null;
};

export const offlineApi = (): Api => createApi(() => Promise.reject(new Error("offline")), "/api");

export function barWith({
  record,
  sent,
  boot = {},
  storage = memoryStorage(),
  api = offlineApi(),
  track = async () => {},
  pathname = "/orders",
  host = null,
}: Options = {}) {
  const store = createStore({ storage });
  if (record) {
    store.state.records.set(1, record);
    store.state.order = [1];
    store.state.selected = 1;
  }
  const history = createHistory({ store, api, track, pathname: () => pathname });
  const annotations = createAnnotations({
    store,
    api,
    host,
    page: () => ({ href: `http://localhost${pathname}`, pathname }),
  });
  const bar = {
    store,
    boot,
    language: neutral,
    features: createFeatures(sent),
    api,
    track,
    history,
    annotations,
  };
  const wrapper = ({ children }: { children: ComponentChildren }) => (
    <BarContext.Provider value={bar}>{children}</BarContext.Provider>
  );
  return { store, wrapper, bar };
}

export function anAnnotation(extra: Partial<Annotation> = {}): Annotation {
  return {
    id: 1,
    status: "pending",
    note: "The title is too small",
    path: "/orders",
    selector: "h1",
    element: { tag: "h1", text: "Orders" },
    ...extra,
  };
}

export function answering(
  routes: (url: string, init?: RequestInit) => Response | Promise<Response>,
) {
  const calls: { url: string; method: string; body: unknown }[] = [];
  const send = async (url: string, init?: RequestInit) => {
    calls.push({
      url,
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
    });
    return routes(url, init);
  };
  return { api: createApi(send, "/_debugbar", () => "token"), calls };
}
