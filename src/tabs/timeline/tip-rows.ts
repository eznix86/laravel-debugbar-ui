import { ms } from "~/format.ts";
import type { TimelineItem } from "~/tabs/timeline/timeline-item.ts";

export function tipRows(item: TimelineItem, self: number | null): [string, string | number][] {
  return [
    ["Start", ms(item.start_ms)],
    ...(item.dot ? [] : [["Duration", ms(item.duration_ms)] as [string, string]]),
    ...(self === null ? [] : [["Self time", ms(self)] as [string, string]]),
    ...(item.includes?.length
      ? [["Includes middleware", item.includes.join(", ")] as [string, string]]
      : []),
    ...item.params,
    ...(item.location ? [["Location", item.location] as [string, string]] : []),
  ];
}
