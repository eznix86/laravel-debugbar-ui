import { activity, type DebugRecord } from "~/types/record.ts";

export type TabContext = {
  record: DebugRecord | null;
  hideEmpty: boolean;
  logsLines: number | null;
  configLoaded: boolean;
  annotationsOn: boolean;
  pendingAnnotations: number;
  timelineCount: (record: DebugRecord) => number;
};

export type Tab = {
  id: string;
  label: string;
  short: string;
  count: number | null | undefined;
  alert: boolean;
};

const activityKinds = {
  cache: ["Cache", "Cache"],
  redis: ["Redis", "Redis"],
  mail: ["Mail", "Mail"],
  views: ["Views", "View"],
  http: ["HTTP", "HTTP"],
  notification: ["Notifications", "Notif"],
  broadcast: ["Broadcasts", "Cast"],
} as const;

const tab = (id: string, count: Tab["count"], label: string = id, short: string = label): Tab => ({
  id,
  label,
  short,
  count,
  alert: id === "exceptions",
});

function core(ctx: TabContext): Tab[] {
  const { record } = ctx;
  const exceptions = record ? activity(record, "exceptions").length : 0;
  const tabs = [
    tab("request", null, "request", "Req"),
    ...(exceptions ? [tab("exceptions", exceptions, "Exceptions", "Err")] : []),
    tab("queries", record?.queries.length, "queries", "SQL"),
    tab("messages", record?.messages.length, "messages", "Log"),
    tab("timeline", record ? ctx.timelineCount(record) : 0, "timeline", "Time"),
  ];
  return ctx.hideEmpty && record
    ? tabs.filter((item) => !["queries", "messages"].includes(item.id) || item.count)
    : tabs;
}

function fromRecord(ctx: TabContext): Tab[] {
  const { record } = ctx;
  const spans = record?.ai?.length ? record.ai.filter((span) => span.parent == null).length : null;
  return [
    ...(spans !== null ? [tab("ai", spans, "AI", "AI")] : []),
    ...(record?.inertia_props ? [tab("inertia", null, "Inertia", "Props")] : []),
    ...(record?.custom ?? []).map((collector) =>
      tab(`custom:${collector.name}`, collector.entries.length, collector.name, collector.name),
    ),
    ...(record?.session ? [tab("session", null, "Session", "Sess")] : []),
  ];
}

function extras(ctx: TabContext): Tab[] {
  return [
    ...(ctx.logsLines !== null ? [tab("logs", ctx.logsLines, "Logs", "Logs")] : []),
    ...(ctx.configLoaded ? [tab("config", null, "Config", "Conf")] : []),
    ...(ctx.annotationsOn
      ? [tab("annotations", ctx.pendingAnnotations, "Annotations", "Notes")]
      : []),
  ];
}

function activityTabs(ctx: TabContext): Tab[] {
  const { record } = ctx;
  if (!record) return [];
  return Object.entries(activityKinds).flatMap(([kind, [label, short]]) => {
    const count = activity(record, kind).length;
    return count ? [tab(kind, count, label, short)] : [];
  });
}

export function listTabs(ctx: TabContext): Tab[] {
  return [...core(ctx), ...fromRecord(ctx), ...extras(ctx), ...activityTabs(ctx)];
}

export function activeTabId(tabs: Tab[], wanted: string): string {
  return tabs.some((item) => item.id === wanted) ? wanted : "request";
}

export const isActivityTab = (id: string): boolean => Object.hasOwn(activityKinds, id);
