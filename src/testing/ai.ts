import type { AiSpan, AiUsage } from "~/types/record.ts";

export const aUsage = (
  input_tokens = 0,
  output_tokens = 0,
  cached_tokens = 0,
  reasoning_tokens = 0,
): AiUsage => ({ input_tokens, output_tokens, cached_tokens, reasoning_tokens });

export const aSpan = (extra: Partial<AiSpan> = {}): AiSpan => ({
  kind: "model",
  name: "demo-model",
  provider: "local",
  model: "demo-model",
  start_ms: 0,
  duration_ms: 10,
  parent: null,
  usage: null,
  finish_reason: null,
  error: null,
  failovers: [],
  approvals: [],
  ...extra,
});
