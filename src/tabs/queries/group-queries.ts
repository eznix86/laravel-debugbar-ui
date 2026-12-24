import {
  filterRows,
  orderRows,
  type Filters,
  type Order,
  type Row,
} from "~/tabs/queries/query-view.ts";
import type { Query } from "~/types/record.ts";

export type Single = { kind: "single"; row: Row };

export type Group = {
  kind: "group";
  anchor: number;
  sql: string;
  rows: Row[];
  total: number;
  sameValues: boolean;
  duplicates: number;
  slow: boolean;
  origin: string | null;
};

export type Item = Single | Group;

export const groupKey = (id: number | null, anchor: number): string => `${id}:${anchor}`;

export const timeOf = (item: Item): number =>
  item.kind === "single" ? item.row.query.duration_ms : item.total;

const sameList = (a: string[], b: string[]): boolean =>
  a.length === b.length && a.every((value, index) => value === b[index]);

const originOf = (query: Query): string => query.origin ?? query.location;

function makeGroup(sql: string, anchor: number, rows: Row[]): Group {
  const [first] = rows;
  const sharedOrigin = rows.every((row) => originOf(row.query) === originOf(first.query));
  return {
    kind: "group",
    anchor,
    sql,
    rows,
    total: rows.reduce((sum, row) => sum + row.query.duration_ms, 0),
    sameValues: rows.every((row) => sameList(row.query.bindings, first.query.bindings)),
    duplicates: rows.filter((row) => row.query.duplicate).length,
    slow: rows.some((row) => row.query.slow),
    origin: sharedOrigin ? originOf(first.query) : null,
  };
}

export function groupRows(rows: Row[], queries: Query[]): Item[] {
  const bySql = new Map<string, Row[]>();
  for (const row of rows) {
    const same = bySql.get(row.query.sql) ?? [];
    same.push(row);
    bySql.set(row.query.sql, same);
  }
  const anchors = new Map<string, number>();
  queries.forEach((query, index) => {
    if (!anchors.has(query.sql)) anchors.set(query.sql, index);
  });
  const seen = new Set<string>();
  const items: Item[] = [];
  for (const row of rows) {
    const { sql } = row.query;
    const same = bySql.get(sql) ?? [];
    if (same.length < 2) items.push({ kind: "single", row });
    else if (!seen.has(sql)) {
      seen.add(sql);
      items.push(makeGroup(sql, anchors.get(sql) ?? row.index, same));
    }
  }
  return items;
}

export function orderItems(items: Item[], order: Order): Item[] {
  return order === "duration" ? items.toSorted((a, b) => timeOf(b) - timeOf(a)) : items;
}

export const longestTime = (items: Item[]): number => Math.max(...items.map(timeOf), 0.001);

export const queryItems = (queries: Query[], filters: Filters): Item[] =>
  orderItems(groupRows(filterRows(queries, filters), queries), filters.order);

export const membersOf = (group: Group, order: Order): Row[] => orderRows(group.rows, order);
