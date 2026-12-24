import type { Api } from "~/api.ts";
import type { Store } from "~/store/create-store.ts";

export const rowKey = (id: number | null, index: number): string => `${id}:${index}`;

export function createQueryActions(store: Store, api: Api) {
  const { state } = store;

  async function toggle<T extends object>(
    current: { loading: true } | T | undefined,
    set: (value: ({ loading: true } | T) | null) => void,
    load: (id: number) => Promise<T>,
  ): Promise<void> {
    const id = state.selected;
    if (id === null || (current && "loading" in current)) return;
    if (current) return set(null);
    set({ loading: true });
    set(await load(id));
  }

  return {
    toggleExplain(index: number): Promise<void> {
      const key = rowKey(state.selected, index);
      return toggle(
        state.explains.get(key),
        (value) => store.setExplain(key, value),
        (id) => api.explain(id, index),
      );
    },
    toggleRows(index: number): Promise<void> {
      const key = rowKey(state.selected, index);
      return toggle(
        state.results.get(key),
        (value) => store.setQueryRows(key, value),
        (id) => api.queryRows(id, index),
      );
    },
  };
}
