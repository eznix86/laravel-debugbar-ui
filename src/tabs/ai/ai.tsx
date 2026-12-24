import { useMemo, useState } from "preact/hooks";
import { AiRow } from "~/tabs/ai/ai-row.tsx";
import { aiSummary, aiTree } from "~/tabs/ai/ai-spans.ts";
import { flattenTree } from "~/tabs/timeline/tree.ts";
import type { DebugRecord } from "~/types/record.ts";
import { Table } from "~/ui/table.tsx";
import { useStore } from "~/use-store.ts";

const head = ["Call", "Details", "Tokens in", "Tokens out", "Duration"];

type Keys = ReadonlySet<string>;

function toggled(keys: Keys, key: string): Keys {
  const next = new Set(keys);
  if (!next.delete(key)) next.add(key);
  return next;
}

export function AiTab({ record }: { record: DebugRecord }) {
  const id = useStore((state) => state.selected);
  const spans = useMemo(() => record.ai ?? [], [record]);
  const tree = useMemo(() => aiTree(spans), [spans]);
  const { facts, errors } = useMemo(() => aiSummary(spans), [spans]);
  const [closed, setClosed] = useState<Keys>(new Set());
  const [shown, setShown] = useState<Keys>(new Set());

  return (
    <div class="dbb-ai">
      <p class="dbb-ai-summary">
        {facts.join(" · ")}
        {errors > 0 && (
          <span class="dbb-ai-error">{` · ${errors} error${errors === 1 ? "" : "s"}`}</span>
        )}
      </p>
      <Table class="dbb-ai-calls" head={head}>
        {tree
          .flatMap((root) => flattenTree(root, id, closed))
          .map((row) => (
            <AiRow
              key={row.key}
              row={row}
              spans={spans}
              shown={shown.has(row.key)}
              onToggle={() => setClosed(toggled(closed, row.key))}
              onShow={() => setShown(toggled(shown, row.key))}
            />
          ))}
      </Table>
    </div>
  );
}
