import { manyQueries, mixedQueries } from "~/dev/generate.ts";

export type DebugRecord = {
  id: number;
  kind?: string;
  method: string;
  uri: string;
  status: number;
  duration_ms: number;
  time_ms: number;
  ip?: string;
  queries: unknown[];
  messages: unknown[];
  activity: { kind: string }[];
  [key: string]: unknown;
};

export type Entry = {
  language: "rust" | "go" | undefined;
  record: DebugRecord;
  features: Record<string, boolean>;
};

export type Api = { config: unknown; logs: unknown; annotations: unknown[] };

const files = import.meta.glob<DebugRecord>("/fixtures/*/*.json", {
  eager: true,
  import: "default",
});
const apiFiles = import.meta.glob<unknown>("/fixtures/*/api/*.json", {
  eager: true,
  import: "default",
});

const fullFeatures = {
  logs: true,
  config: true,
  explain: true,
  query_result: true,
  timeline_queries: true,
  annotations: true,
};

function languageOf(folder: string): Entry["language"] {
  return folder === "rust" || folder === "go" ? folder : undefined;
}

function load(): Record<string, Entry> {
  const entries: Record<string, Entry> = {};
  for (const [path, record] of Object.entries(files)) {
    const [folder, file] = path.replace("/fixtures/", "").replace(".json", "").split("/");
    const name = folder === "synthetic" ? file : `${folder}/${file}`;
    entries[name] = {
      language: languageOf(folder),
      record,
      features: name === "empty" ? {} : fullFeatures,
    };
  }
  const base = entries["go/orders"].record;
  entries["many-queries"] = {
    language: undefined,
    record: manyQueries(base),
    features: fullFeatures,
  };
  entries["queries-mixed"] = {
    language: undefined,
    record: mixedQueries(base),
    features: fullFeatures,
  };
  const old = structuredClone(entries["rust/demo"].record);
  delete old.phases;
  entries["old-record"] = {
    language: undefined,
    record: { ...old, id: old.id + 1 },
    features: fullFeatures,
  };
  return entries;
}

export const entries = load();

export const recordNames = Object.keys(entries);

export function apiFor(name: string): Api {
  const folder = entries[name].language ?? "rust";
  const read = (file: string) => apiFiles[`/fixtures/${folder}/api/${file}.json`];
  return {
    config: read("config"),
    logs: read("logs"),
    annotations: structuredClone(read("annotations")) as unknown[],
  };
}
