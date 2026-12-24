import { dotted } from "~/format.ts";
import { aiItems } from "~/tabs/ai/ai-spans.ts";
import type { TimelineItem } from "~/tabs/timeline/timeline-item.ts";
import { isRequest, type ActivityEntry, type DebugRecord } from "~/types/record.ts";

const activityKind: Record<string, string> = {
  cache: "cache",
  redis: "cache",
  http: "http",
  views: "view",
  mail: "mail",
  notification: "notification",
  broadcast: "broadcast",
};

const driverFields: Record<string, string> = {
  cache: "store",
  mail: "mailer",
  notification: "sender",
};

const concepts: Record<string, string> = {
  mail: "Mail",
  notification: "Notification",
  broadcast: "Broadcast",
};

const isTimed = (entry: ActivityEntry): boolean =>
  entry.kind !== "mail" || entry.message.toLowerCase() === "mail sent";

function activityItem(entry: ActivityEntry): TimelineItem {
  const fields = entry.fields ?? [];
  const field = (name: string) => fields.find(([key]) => key === name)?.[1];
  const message =
    entry.kind === "http"
      ? entry.message.replace(/\s+\d+(?:\.\d+)?(?:µs|ms|s)$/, "")
      : entry.message;
  const labels: Record<string, () => [string, string]> = {
    cache: () => ["Cache", dotted(entry.message.replace(/^cache\s+/i, ""), field("store"))],
    http: () => ["HTTP", message.replace(/^http\s+/i, "")],
    views: () => ["View", field("view") ?? message],
  };
  const [label, detail] = labels[entry.kind]?.() ?? [concepts[entry.kind] ?? message, ""];
  const drivers: Record<string, () => string | undefined> = {
    mail: () => field("mailer"),
    notification: () =>
      entry.message.startsWith("Slack")
        ? "slack"
        : ["sms", field("sender")].filter(Boolean).join(" · "),
    broadcast: () => "log",
  };
  return {
    label,
    detail,
    driver: drivers[entry.kind]?.(),
    dot: entry.duration_ms == null,
    start_ms: Math.max(entry.at_ms - (entry.duration_ms ?? 0), 0),
    duration_ms: entry.duration_ms ?? 0,
    kind: activityKind[entry.kind],
    params: fields
      .filter(([key]) => key !== "location" && key !== driverFields[entry.kind])
      .map(([key, value]): [string, string] => [
        key,
        key === "payload" && value.length > 200 ? `${value.slice(0, 200)}…` : value,
      ]),
    location: field("location"),
  };
}

const contains = (outer: TimelineItem, inner: TimelineItem): boolean =>
  !outer.dot &&
  inner.start_ms + 0.001 >= outer.start_ms &&
  inner.start_ms + inner.duration_ms <= outer.start_ms + outer.duration_ms + 0.001;

function containerOf(item: TimelineItem, earlier: TimelineItem[]): TimelineItem | undefined {
  const run = item.ai && !item.media;
  return earlier
    .filter((other) => !(run && other.ai) && contains(other, item))
    .reduce<TimelineItem | undefined>(
      (shortest, other) =>
        !shortest || other.duration_ms <= shortest.duration_ms ? other : shortest,
      undefined,
    );
}

export function timelineItems(record: DebugRecord, withQueries: boolean): TimelineItem[] {
  const items: TimelineItem[] = [
    ...(record.phases ?? []).map((phase): TimelineItem => ({
      label: phase.kind === "handler" ? "Handler" : "Middleware",
      detail: phase.detail,
      start_ms: phase.start_ms,
      duration_ms: phase.duration_ms,
      kind: phase.kind,
      params: [],
      includes: phase.includes ?? [],
    })),
    ...(record.measures ?? []).map((measure): TimelineItem => ({
      label: measure.label,
      start_ms: measure.start_ms,
      duration_ms: measure.duration_ms,
      kind: "measure",
      params: measure.params ?? [],
    })),
    ...(record.activity ?? [])
      .filter((entry) => activityKind[entry.kind] && isTimed(entry))
      .map(activityItem),
    ...aiItems(record),
    ...(withQueries
      ? record.queries.map((query): TimelineItem => ({
          label: "Query",
          detail: query.sql.replace(/\s+/g, " ").trim(),
          start_ms: query.start_ms,
          duration_ms: query.duration_ms,
          kind: "query",
          params: [],
          sql: query.sql,
          location: query.location,
        }))
      : []),
  ].sort((a, b) => a.start_ms - b.start_ms || b.duration_ms - a.duration_ms);
  items.forEach((item, position) => {
    item.parent = item.within ?? containerOf(item, items.slice(0, position));
  });
  return items;
}

export function requestItem(record: DebugRecord): TimelineItem {
  const http = isRequest(record);
  const path = (record.uri ?? "").split("?")[0];
  return {
    label: http ? "Request" : record.kind === "job" ? "Job" : "Command",
    detail: http ? (record.route ?? path) : record.uri,
    start_ms: 0,
    duration_ms: record.duration_ms,
    kind: "request",
    params: [],
    chips:
      http && record.method && record.status
        ? { method: record.method, status: record.status }
        : null,
  };
}

const counted = new WeakMap<DebugRecord, [number | null, number | null]>();

export function timelineCount(record: DebugRecord, withQueries: boolean): number {
  const slot = counted.get(record) ?? [null, null];
  const at = withQueries ? 1 : 0;
  slot[at] ??= timelineItems(record, withQueries).length;
  counted.set(record, slot);
  return slot[at];
}
