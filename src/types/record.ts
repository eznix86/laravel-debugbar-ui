export type Field = [string, string];

export type Pairs = Field[];

export type CodeSample = { file: string; line: number; start_line: number; lines: string[] };

export type Frame = { function: string; location: string };

export type ActivityEntry = {
  kind: string;
  message: string;
  fields: Field[];
  at_ms: number;
  duration_ms?: number | null;
  value?: unknown;
  code?: CodeSample;
  trace?: Frame[];
};

export type Message = {
  message: string;
  level: string;
  target: string;
  fields: Field[];
  at_ms: number;
  value?: unknown;
  location?: string | null;
};

export type CustomCollector = { name: string; entries: unknown[] };

export type AiUsage = {
  input_tokens: number;
  output_tokens: number;
  cached_tokens: number;
  cache_write_tokens?: number;
  reasoning_tokens: number;
};

export type AiDetails = {
  inputs?: number;
  dimensions?: number;
  cache_hits?: number;
  cache_misses?: number;
  questions?: number;
  images?: number;
  mime_type?: string;
  bytes?: number;
  segments?: number;
  audio_seconds?: number;
};

export type AiPart = { label: string; value: unknown };

export type AiContent = { earlier?: number; input: AiPart[]; output: AiPart[] };

export type AiSpan = {
  kind: string;
  name: string;
  provider?: string;
  model?: string;
  start_ms: number;
  duration_ms?: number | null;
  parent?: number | null;
  usage?: AiUsage | null;
  details?: AiDetails | null;
  content?: AiContent | null;
  finish_reason?: string | null;
  error?: string | null;
  failovers?: string[];
  approvals?: string[];
};

export type Environment = {
  laravel_version?: string;
  app_name?: string;
  environment?: string;
  debug?: boolean;
  url?: string;
  locale?: string;
  request_locale?: string;
};

export type RecordUser = { guest?: boolean; id?: string | number; column?: string };

export type Query = {
  sql: string;
  bindings: string[];
  bindings_hidden?: boolean;
  origin?: string | null;
  backtrace?: string[];
  explainable?: boolean;
  runnable?: boolean;
  connection: string;
  dialect?: string;
  location: string;
  start_ms: number;
  duration_ms: number;
  duplicate: boolean;
  slow: boolean;
};

export type Measure = {
  label: string;
  start_ms: number;
  duration_ms: number;
  params?: Field[];
};

export type Phase = {
  kind: string;
  detail?: string;
  start_ms: number;
  duration_ms: number;
  includes?: string[];
};

export type DebugRecord = {
  kind?: string;
  time_ms?: number;
  ip?: string | null;
  method: string;
  uri: string;
  status: number;
  duration_ms: number;
  route_name?: string;
  handler?: string;
  handler_location?: string;
  middleware?: string[];
  user?: RecordUser | null;
  details?: Pairs;
  environment?: Environment | null;
  request_body?: unknown;
  request_headers?: Pairs;
  response_headers?: Pairs;
  cookies?: Pairs;
  inertia_component?: string | null;
  inertia_page_file?: string | null;
  queries: Query[];
  queries_excluded?: number;
  measures?: Measure[];
  phases?: Phase[];
  messages: Message[];
  activity?: ActivityEntry[];
  ai?: AiSpan[];
  inertia_props?: unknown;
  custom?: CustomCollector[];
  session?: unknown;
  memory_peak_bytes?: number;
  memory_request_peak_bytes?: number | null;
  route?: string;
};

export type MissingRecord = { missing: number };

export const isRequest = (item: { kind?: string }): boolean =>
  !item.kind || item.kind === "request";

export function activity(record: DebugRecord, kind: string): ActivityEntry[] {
  return (record.activity ?? []).filter((entry) => entry.kind === kind);
}
