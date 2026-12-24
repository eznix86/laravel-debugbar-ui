import { useMemo } from "preact/hooks";
import { AiEntry } from "~/tabs/ai/ai-entry.tsx";
import { aiSummary, isEntry } from "~/tabs/ai/ai-spans.ts";
import type { DebugRecord } from "~/types/record.ts";
import { classes } from "~/ui/classes.ts";

export function AiTab({ record }: { record: DebugRecord }) {
  const spans = useMemo(() => record.ai ?? [], [record]);

  return (
    <div class="dbb-ai">
      <dl class="dbb-ai-summary">
        {aiSummary(spans).map(([key, value]) => (
          <div key={key} class={classes(key === "Errors" && value !== 0 && "is-failed")}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {spans.map(
        (span, index) => isEntry(span) && <AiEntry key={index} spans={spans} index={index} />,
      )}
    </div>
  );
}
