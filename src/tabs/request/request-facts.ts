import { isRequest, type DebugRecord } from "~/types/record.ts";

const kindLabels: Record<string, string> = {
  request: "HTTP request",
  command: "Console command",
  job: "Queued job",
};

export const kindLabel = (kind: string | undefined): string =>
  kindLabels[kind ?? "request"] ?? kind ?? kindLabels.request;

export function uriLabel(record: DebugRecord): string {
  if (isRequest(record)) return "URI";
  return record.kind === "job" ? "Job" : "Command";
}

export const queryTime = (record: DebugRecord): number =>
  record.queries.reduce((sum, query) => sum + query.duration_ms, 0);

export const isMasked = (value: string): boolean => value === "••••••";
