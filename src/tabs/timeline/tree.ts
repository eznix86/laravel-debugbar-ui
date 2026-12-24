import { covered } from "~/tabs/covered.ts";
import { isPhase, type TimelineItem } from "~/tabs/timeline/timeline-item.ts";

export type TreeNode<T = TimelineItem> = { item: T; index: number; children: TreeNode<T>[] };

export type FlatRow<T = TimelineItem> = {
  node: TreeNode<T>;
  key: string;
  lines: string[];
  open: boolean;
};

export function buildTree(request: TimelineItem, items: TimelineItem[]): TreeNode {
  const nodes = [request, ...items].map((item, index): TreeNode => ({ item, index, children: [] }));
  const byItem = new Map(nodes.map((node) => [node.item, node]));
  for (const node of nodes.slice(1)) byItem.get(node.item.parent ?? request)?.children.push(node);
  return nodes[0];
}

export function flattenTree<T>(
  root: TreeNode<T>,
  id: number | null,
  closed: ReadonlySet<string>,
): FlatRow<T>[] {
  const rows: FlatRow<T>[] = [];
  const visit = (node: TreeNode<T>, guides: string[], last: boolean, depth: number): void => {
    const key = `${id}:${node.index}`;
    const open = !closed.has(key);
    const lines = depth ? [...guides, last ? "is-elbow is-last" : "is-elbow"] : [];
    rows.push({ node, key, lines, open });
    if (!open) return;
    const inherited = depth ? [...guides, last ? "" : "is-line"] : [];
    node.children.forEach((child, position) =>
      visit(child, inherited, position === node.children.length - 1, depth + 1),
    );
  };
  visit(root, [], true, 0);
  return rows;
}

export function selfTime(item: TimelineItem, children: TreeNode[]): number | null {
  const timed = children.map((child) => child.item).filter((child) => !child.dot);
  if (!timed.length) return null;
  const end = item.start_ms + item.duration_ms;
  const inside = timed.map((child) => {
    const start = Math.max(child.start_ms, item.start_ms);
    return {
      start_ms: start,
      duration_ms: Math.max(Math.min(child.start_ms + child.duration_ms, end) - start, 0),
    };
  });
  const spent = Math.max(item.duration_ms - covered(inside), 0);
  return spent >= 0.005 ? spent : null;
}

export function slowestOf(items: TimelineItem[]): TimelineItem | null {
  const parents = new Set(items.map((item) => item.parent));
  const timed = items.filter(
    (item) => !item.dot && !isPhase(item) && !(item.ai === "agent" && parents.has(item)),
  );
  if (timed.length < 2) return null;
  return timed.reduce((longest, item) => (item.duration_ms > longest.duration_ms ? item : longest));
}

export const percent = (value: number, total: number): string =>
  `${((value / total) * 100).toFixed(value / total < 0.1 ? 1 : 0)}%`;

export type Repeat = { label: string; kind: string; count: number; total: number };

export function repeatedLabels(items: TimelineItem[]): Repeat[] {
  const groups = new Map<string, Repeat>();
  for (const item of items.filter((entry) => !entry.dot && !isPhase(entry))) {
    const label = item.detail ? `${item.label} ${item.detail}` : item.label;
    const group = groups.get(label) ?? { label, kind: item.kind, count: 0, total: 0 };
    group.count += 1;
    group.total += item.duration_ms;
    groups.set(label, group);
  }
  return [...groups.values()].filter((group) => group.count > 1).sort((a, b) => b.total - a.total);
}
