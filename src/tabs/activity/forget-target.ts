import type { ActivityEntry } from "~/types/record.ts";

export type ForgetTarget = { store: string; key: string };

export function forgetTarget(entry: ActivityEntry): ForgetTarget | null {
  if (entry.kind !== "cache" || !/hit|written/i.test(entry.message)) return null;
  const field = (name: string) => entry.fields.find(([key]) => key === name)?.[1];
  const key = field("key");
  return key ? { store: field("store") ?? "", key } : null;
}

export const forgetId = ({ store, key }: ForgetTarget): string => `${store}\u0000${key}`;
