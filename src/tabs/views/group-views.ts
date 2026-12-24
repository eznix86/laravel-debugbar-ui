import type { ActivityEntry } from "~/types/record.ts";

export type ViewGroup = {
  name: string;
  file: string | undefined;
  first: number;
  count: number;
  params: string | undefined;
  data: unknown;
  total: number;
  timed: boolean;
};

const field = (entry: ActivityEntry, name: string) =>
  entry.fields.find(([key]) => key === name)?.[1];

export function groupViews(entries: ActivityEntry[]): ViewGroup[] {
  const groups = new Map<string, ViewGroup>();
  for (const entry of entries) {
    const name = field(entry, "view") ?? entry.message;
    const file = field(entry, "file");
    const key = `${name} ${file}`;
    const group = groups.get(key) ?? {
      name,
      file,
      first: entry.at_ms,
      count: 0,
      params: undefined,
      data: undefined,
      total: 0,
      timed: false,
    };
    group.count += 1;
    group.params = field(entry, "params") ?? group.params;
    group.data = entry.value ?? group.data;
    group.total += entry.duration_ms ?? 0;
    group.timed ||= entry.duration_ms != null;
    groups.set(key, group);
  }
  return [...groups.values()];
}

export function paramsText(params: string): string {
  return `${params} ${params === "1" ? "param" : "params"}`;
}
