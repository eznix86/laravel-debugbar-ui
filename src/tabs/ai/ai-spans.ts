import { audioLength, dotted, ms, size, tokenCount } from "~/format.ts";
import { covered } from "~/tabs/covered.ts";
import { aiMediaKinds } from "~/tabs/kinds.ts";
import type { TreeNode } from "~/tabs/timeline/tree.ts";
import type { AiDetails, AiSpan, AiUsage, DebugRecord } from "~/types/record.ts";

export type AiKind = "agent" | "model" | "tool";

export type AiParam = [string, string | number];

export type AiTimelineItem = {
  label: string;
  driver: string;
  dot: boolean;
  start_ms: number;
  duration_ms: number;
  kind: AiKind;
  tokens: number;
  error: string | null | undefined;
  ai: string;
  media: boolean;
  params: AiParam[];
  within?: AiTimelineItem;
};

export const aiKind = (span: AiSpan): AiKind =>
  span.kind === "agent" || span.kind === "tool" ? span.kind : "model";

export const aiMedia = (span: AiSpan): boolean => !["agent", "model", "tool"].includes(span.kind);

export const aiMediaKind = (kind: string | undefined): keyof typeof aiMediaKinds | undefined =>
  kind !== undefined && kind in aiMediaKinds ? (kind as keyof typeof aiMediaKinds) : undefined;

export const totalTokens = (usage: AiUsage | null | undefined): number =>
  usage ? usage.input_tokens + usage.output_tokens : 0;

export function aiUsage(spans: AiSpan[], index: number): AiUsage | null | undefined {
  const span = spans[index];
  if (span.usage || span.kind !== "agent") return span.usage;
  const calls = spans.filter(
    (child) => child.parent === index && child.kind === "model" && child.usage,
  );
  if (!calls.length) return null;
  const sum = (key: keyof AiUsage) =>
    calls.reduce((total, call) => total + (call.usage![key] ?? 0), 0);
  return {
    input_tokens: sum("input_tokens"),
    output_tokens: sum("output_tokens"),
    cached_tokens: sum("cached_tokens"),
    cache_write_tokens: sum("cache_write_tokens"),
    reasoning_tokens: sum("reasoning_tokens"),
  };
}

export function aiFinish(spans: AiSpan[], index: number): string | null | undefined {
  const span = spans[index];
  if (span.finish_reason !== "model") return span.finish_reason;
  const calls = spans.filter(
    (call) => call.parent === index && call.kind === "model" && call.finish_reason,
  );
  return calls.sort((a, b) => a.start_ms - b.start_ms).at(-1)?.finish_reason ?? span.finish_reason;
}

const present = (value: unknown): boolean => value !== null && value !== undefined && value !== "";

export function aiDetails(details: AiDetails | null | undefined): [string, string | number][] {
  if (!details) return [];
  const rows: [string, string | number | null | undefined][] = [
    ["Inputs", details.inputs],
    ["Dimensions", details.dimensions],
    ["Cached inputs", details.cache_hits],
    ["Not cached", details.cache_hits == null ? null : details.cache_misses],
    ["Questions", details.questions],
    ["Images", details.images],
    ["Format", details.mime_type],
    ["Size", details.bytes == null ? null : size(details.bytes)],
    ["Segments", details.segments],
    ["Audio length", details.audio_seconds == null ? null : audioLength(details.audio_seconds)],
  ];
  return rows.filter((row): row is [string, string | number] => present(row[1]));
}

function aiParams(
  span: AiSpan,
  usage: AiUsage | null | undefined,
  finish: string | null | undefined,
): AiParam[] {
  const params: [string, string | number | null | undefined][] = [
    ["Provider", span.provider],
    ["Model", span.model],
    ["Input tokens", usage?.input_tokens],
    ["Output tokens", usage?.output_tokens],
    ["Cached tokens", usage?.cached_tokens || null],
    ["Tokens written to cache", usage?.cache_write_tokens || null],
    ["Reasoning tokens", usage?.reasoning_tokens || null],
    ...aiDetails(span.details),
    ["Finish reason", finish],
    ["Failover", (span.failovers ?? []).join("; ")],
    ["Waiting for approval", (span.approvals ?? []).join(", ")],
    ["Error", span.error],
  ];
  return params.filter((param): param is AiParam => present(param[1]));
}

export function aiItems(record: Pick<DebugRecord, "ai">): AiTimelineItem[] {
  const spans = record.ai ?? [];
  const items = spans.map((span, index): AiTimelineItem => {
    const usage = aiUsage(spans, index);
    return {
      label: span.name,
      driver:
        span.kind === "tool"
          ? ""
          : span.kind === "model"
            ? (span.provider ?? "")
            : dotted(span.provider, span.model),
      dot: span.duration_ms == null,
      start_ms: span.start_ms,
      duration_ms: span.duration_ms ?? 0,
      kind: aiKind(span),
      tokens: span.kind === "tool" ? 0 : totalTokens(usage),
      error: span.error,
      ai: span.kind,
      media: aiMedia(span),
      params: aiParams(span, usage, aiFinish(spans, index)),
    };
  });
  spans.forEach((span, index) => {
    const parent = span.parent == null ? undefined : items[span.parent];
    if (parent) items[index].within = parent;
  });
  return items;
}

export type AiSummary = { facts: string[]; errors: number };

const counted = (value: number, one: string): string => `${value} ${one}${value === 1 ? "" : "s"}`;

export function aiSummary(spans: AiSpan[]): AiSummary {
  const failedRun = (span: AiSpan, index: number) =>
    span.kind === "agent" && spans.some((child) => child.parent === index && child.error);
  const tokens = spans.reduce(
    (total, span, index) =>
      span.kind === "agent" || aiMedia(span) ? total + totalTokens(aiUsage(spans, index)) : total,
    0,
  );
  const models = spans.filter((span) => span.kind === "model").length;
  const tools = spans.filter((span) => span.kind === "tool").length;
  return {
    facts: [
      ms(covered(spans)),
      tokens > 0 && `${tokenCount(tokens)} tokens`,
      models > 0 && counted(models, "model call"),
      tools > 0 && counted(tools, "tool call"),
    ].filter((fact) => fact !== false),
    errors: spans.filter((span, index) => span.error && !failedRun(span, index)).length,
  };
}

export function aiTree(spans: AiSpan[]): TreeNode<AiSpan>[] {
  const nodes = spans.map((item, index): TreeNode<AiSpan> => ({ item, index, children: [] }));
  const roots: TreeNode<AiSpan>[] = [];
  for (const node of nodes) {
    const siblings = node.item.parent == null ? roots : nodes[node.item.parent]?.children;
    (siblings ?? roots).push(node);
  }
  const byStart = (a: TreeNode<AiSpan>, b: TreeNode<AiSpan>) => a.item.start_ms - b.item.start_ms;
  for (const node of nodes) node.children.sort(byStart);
  return roots.sort(byStart);
}

export function aiNotes(spans: AiSpan[], index: number): string {
  const { details, failovers, approvals } = spans[index];
  const usage = aiUsage(spans, index);
  return [
    aiFinish(spans, index),
    usage?.cached_tokens && `${usage.cached_tokens} cached tokens`,
    usage?.cache_write_tokens && `${usage.cache_write_tokens} tokens written to cache`,
    usage?.reasoning_tokens && `${usage.reasoning_tokens} reasoning tokens`,
    details?.inputs != null && counted(details.inputs, "input"),
    details?.cache_hits != null && `${details.cache_hits} from cache`,
    details?.dimensions != null && counted(details.dimensions, "dimension"),
    details?.questions != null && counted(details.questions, "question"),
    details?.images != null && counted(details.images, "image"),
    details?.mime_type,
    details?.bytes != null && size(details.bytes),
    details?.segments != null && counted(details.segments, "segment"),
    details?.audio_seconds != null && `${audioLength(details.audio_seconds)} of audio`,
    failovers?.length && `failover: ${failovers.join("; ")}`,
    approvals?.length && `waiting for approval: ${approvals.join(", ")}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export const aiDuration = (span: AiSpan): string =>
  span.duration_ms == null ? "" : ms(span.duration_ms);
