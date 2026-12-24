import { aiDuration, aiKind } from "~/tabs/ai/ai-spans.ts";
import { timelineKinds } from "~/tabs/kinds.ts";
import type { AiSpan } from "~/types/record.ts";
import { KindIcon } from "~/ui/kind-icon.tsx";
import { Table } from "~/ui/table.tsx";

const head = ["Step or tool", "Input", "Output", "Cached", "Reasoning", "Finish", "Duration"];

const count = (value: number | undefined): number | "" => value || "";

export function AiCalls({ spans, index }: { spans: AiSpan[]; index: number }) {
  const calls = spans
    .filter((span) => span.parent === index)
    .sort((a, b) => a.start_ms - b.start_ms);
  if (!calls.length) return null;

  return (
    <Table class="dbb-ai-calls" head={head}>
      {calls.map((span, position) => (
        <Table.Row key={position} class={span.error ? "is-failed" : undefined}>
          <Table.Cell>
            <KindIcon kind={aiKind(span)} name={timelineKinds[aiKind(span)]} />
            <span class="dbb-ai-name">{span.name}</span>
            {span.provider && <span class="dbb-tl-driver">{span.provider}</span>}
            {span.error && <div class="dbb-ai-error">{span.error}</div>}
          </Table.Cell>
          <Table.Cell>{count(span.usage?.input_tokens)}</Table.Cell>
          <Table.Cell>{count(span.usage?.output_tokens)}</Table.Cell>
          <Table.Cell>{count(span.usage?.cached_tokens)}</Table.Cell>
          <Table.Cell>{count(span.usage?.reasoning_tokens)}</Table.Cell>
          <Table.Cell>{span.finish_reason ?? ""}</Table.Cell>
          <Table.Cell>{aiDuration(span)}</Table.Cell>
        </Table.Row>
      ))}
    </Table>
  );
}
