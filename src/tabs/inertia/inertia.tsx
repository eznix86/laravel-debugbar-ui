import { DataTree } from "~/tabs/data-tree.tsx";
import { FileLink } from "~/tabs/file-link.tsx";
import type { DebugRecord } from "~/types/record.ts";

export function InertiaTab({ record }: { record: DebugRecord }) {
  return (
    <>
      {record.inertia_page_file && (
        <p class="dbb-note">
          Page: <FileLink location={record.inertia_page_file} />
        </p>
      )}
      <div class="dbb-json">
        <DataTree value={record.inertia_props} name="props" path="props" />
      </div>
    </>
  );
}
