import { clock, ms } from "~/format.ts";
import type { State } from "~/store/state.ts";
import { activity } from "~/types/record.ts";

export type HistoryItem =
  | { id: number; loading: true }
  | {
      id: number;
      loading?: false;
      kind?: string;
      method: string;
      uri: string;
      status: number;
      duration_ms: number;
      time_ms?: number;
      ip?: string | null;
      queries?: number;
      exceptions?: number;
    };

type Source = Pick<State, "history" | "menuQuery" | "order" | "records">;

export function localSummaries(state: Pick<State, "order" | "records">): HistoryItem[] {
  return [...state.order].reverse().map((id): HistoryItem => {
    const record = state.records.get(id);
    if (!record || "missing" in record) return { id, loading: true };
    return {
      ...record,
      id,
      queries: record.queries.length,
      exceptions: activity(record, "exceptions").length,
    };
  });
}

export function historyItems(state: Source): HistoryItem[] {
  const { history } = state;
  if (history.error === "failed" || (!history.items.length && history.loading)) {
    const query = state.menuQuery.trim().toLowerCase();
    return localSummaries(state).filter(
      (item) =>
        !query || (!item.loading && `${item.method} ${item.uri}`.toLowerCase().includes(query)),
    );
  }
  return history.error ? [] : (history.items as HistoryItem[]);
}

export type Step = 1 | -1 | "first" | "last";

export function moveActive(ids: number[], active: number | null, step: Step): number | null {
  if (!ids.length) return active;
  if (step === "first") return ids[0];
  if (step === "last") return ids[ids.length - 1];
  const index = ids.indexOf(active ?? -1);
  return ids[Math.min(Math.max(index + step, 0), ids.length - 1)];
}

export function rowTitle(item: Exclude<HistoryItem, { loading: true }>): string {
  return [
    `#${item.id}`,
    item.method,
    item.uri,
    item.ip ? `from ${item.ip}` : "",
    item.time_ms ? new Date(item.time_ms).toLocaleString() : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export const rowTime = (item: Exclude<HistoryItem, { loading: true }>): string =>
  item.time_ms ? clock(item.time_ms) : ms(item.duration_ms);
