import { megabytes, ms, size, statusOf } from "~/format.ts";
import type { DebugRecord } from "~/types/record.ts";

function Memory({ record }: { record: DebugRecord }) {
  if (record.memory_request_peak_bytes != null) {
    return (
      <span class="dbb-meta-memory" title="Request memory">
        <span class="dbb-dot">·</span>
        {size(record.memory_request_peak_bytes)}
      </span>
    );
  }
  if (!record.memory_peak_bytes) return null;
  return (
    <span class="dbb-meta-memory" title="Peak memory">
      <span class="dbb-dot">·</span>
      {megabytes(record.memory_peak_bytes)}
    </span>
  );
}

export function RequestSummary({ record }: { record: DebugRecord }) {
  return (
    <>
      <span class={`dbb-status ${statusOf(record)}`}>{record.status}</span>
      <span>{record.method}</span>
      <span class="dbb-meta-uri" title={record.uri}>
        {record.uri}
      </span>
      {record.route && record.route !== record.uri && (
        <span class="dbb-route" title="Route">
          {record.route}
        </span>
      )}
      <span class="dbb-dot">·</span>
      <span class="dbb-meta-time">{ms(record.duration_ms)}</span>
      <Memory record={record} />
    </>
  );
}
