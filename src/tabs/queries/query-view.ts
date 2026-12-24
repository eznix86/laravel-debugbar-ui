import type { DebugRecord, Query } from "~/types/record.ts";
import { ms } from "~/format.ts";

export type Order = "time" | "duration";

export type Row = { query: Query; index: number };

export type Filters = { onlyDuplicates: boolean; connection: string; order: Order };

export const connectionsOf = (queries: Query[]): string[] => [
  ...new Set(queries.map((query) => query.connection)),
];

export const duplicatesOf = (queries: Query[]): number =>
  queries.filter((query) => query.duplicate).length;

export const longestOf = (queries: Query[]): number =>
  Math.max(...queries.map((query) => query.duration_ms), 0.001);

export function filterRows(queries: Query[], filters: Omit<Filters, "order">): Row[] {
  const connections = connectionsOf(queries);
  let rows = queries.map((query, index) => ({ query, index }));
  if (filters.onlyDuplicates) rows = rows.filter(({ query }) => query.duplicate);
  if (connections.includes(filters.connection)) {
    rows = rows.filter(({ query }) => query.connection === filters.connection);
  }
  return rows;
}

export function orderRows(rows: Row[], order: Order): Row[] {
  return order === "duration"
    ? rows.toSorted((a, b) => b.query.duration_ms - a.query.duration_ms)
    : rows;
}

export function summaryText(record: DebugRecord): string {
  const { queries } = record;
  const total = queries.reduce((sum, query) => sum + query.duration_ms, 0);
  const duplicates = duplicatesOf(queries);
  const excluded = record.queries_excluded;
  return [
    `${queries.length} ${queries.length === 1 ? "query" : "queries"} in ${ms(total)}`,
    ...(duplicates ? [`${duplicates} duplicates`] : []),
    ...(excluded ? [`${excluded} excluded`] : []),
  ].join(" · ");
}

export const emptyText = (record: DebugRecord): string =>
  `No queries.${record.queries_excluded ? ` ${record.queries_excluded} excluded.` : ""}`;
