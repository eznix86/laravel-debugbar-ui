import { DataTree } from "~/tabs/data-tree.tsx";
import type { CustomCollector } from "~/types/record.ts";

export function CustomTab({ collector }: { collector: CustomCollector | undefined }) {
  if (!collector?.entries.length) return <p class="dbb-empty">No entries.</p>;

  return (
    <div class="dbb-json">
      {collector.entries.map((entry, index) => (
        <DataTree
          key={index}
          value={entry}
          name={index}
          path={`custom-${collector.name}-${index}`}
        />
      ))}
    </div>
  );
}
