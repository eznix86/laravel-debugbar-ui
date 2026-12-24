export type ItemParam = [string, string | number];

export type TimelineItem = {
  label: string;
  detail?: string;
  driver?: string | null;
  dot?: boolean;
  start_ms: number;
  duration_ms: number;
  kind: string;
  params: ItemParam[];
  includes?: string[];
  sql?: string;
  location?: string;
  tokens?: number;
  error?: string | null;
  ai?: string;
  media?: boolean;
  within?: TimelineItem;
  parent?: TimelineItem;
  chips?: { method: string; status: number } | null;
};

export const isPhase = (item: TimelineItem): boolean =>
  item.kind === "middleware" || item.kind === "handler";
