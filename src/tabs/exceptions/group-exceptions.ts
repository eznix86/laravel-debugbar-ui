import type { ActivityEntry } from "~/types/record.ts";

export type ExceptionGroup = {
  entry: ActivityEntry;
  count: number;
  type: string;
  location: string | undefined;
  causes: string[];
};

const field = (entry: ActivityEntry, name: string) =>
  entry.fields.find(([key]) => key === name)?.[1];

function causesOf(entry: ActivityEntry): string[] {
  try {
    const parsed: unknown = JSON.parse(field(entry, "causes") ?? "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function groupExceptions(entries: ActivityEntry[]): ExceptionGroup[] {
  const groups = new Map<string, ExceptionGroup>();
  for (const entry of entries) {
    const key = `${entry.message}\u0000${field(entry, "location") ?? ""}`;
    const found = groups.get(key);
    if (found) found.count += 1;
    else {
      groups.set(key, {
        entry,
        count: 1,
        type: field(entry, "type") ?? "Error",
        location: field(entry, "location"),
        causes: causesOf(entry),
      });
    }
  }
  return [...groups.values()];
}
