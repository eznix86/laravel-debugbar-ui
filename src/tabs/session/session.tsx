import type { DebugRecord } from "~/types/record.ts";
import { DataTree } from "~/tabs/data-tree.tsx";

export function SessionTab({ record }: { record: DebugRecord }) {
  return (
    <div class="dbb-json">
      <DataTree value={record.session} name="session" path="session" />
    </div>
  );
}
