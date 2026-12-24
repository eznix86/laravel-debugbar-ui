import { readJson, type ExtraName } from "~/api.ts";
import type { Storage } from "~/store/create-store.ts";
import type { Bar } from "~/use-store.ts";

export const unavailableKey = "laravel-debugbar-unavailable";

export async function loadExtra(
  name: ExtraName,
  { api, store, features, boot }: Bar,
  session: Storage = sessionStorage,
): Promise<void> {
  if (!features.active(name)) return;
  const unavailable = new Set<string>(JSON.parse(session.getItem(unavailableKey) || "[]"));
  if (!boot.features && unavailable.has(name)) return;
  const response = await api.extra(name);
  if (response?.status === 403 || response?.status === 404) {
    unavailable.add(name);
    session.setItem(unavailableKey, JSON.stringify([...unavailable]));
  }
  store.state[name] = response?.ok ? ((await readJson(response)) as never) : null;
  store.notify();
}
