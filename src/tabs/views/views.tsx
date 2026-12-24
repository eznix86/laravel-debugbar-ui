import { useMemo } from "preact/hooks";
import { ms } from "~/format.ts";
import { selectedRecord } from "~/store/state.ts";
import { Badge } from "~/ui/badge.tsx";
import { Table } from "~/ui/table.tsx";
import { activity } from "~/types/record.ts";
import { useStore } from "~/use-store.ts";
import { FileLink } from "~/tabs/file-link.tsx";
import { DataTree } from "~/tabs/data-tree.tsx";
import { groupViews, paramsText } from "~/tabs/views/group-views.ts";

export function ViewsTab() {
  const record = useStore(selectedRecord);
  const groups = useMemo(() => groupViews(record ? activity(record, "views") : []), [record]);

  if (!groups.length) return <p class="dbb-empty">No views</p>;

  return (
    <Table>
      {groups.map((group) => (
        <Table.Row key={`${group.name} ${group.file}`}>
          <Table.Cell variant="time">{ms(group.first)}</Table.Cell>
          <Table.Cell>
            <span class="dbb-mono">{group.name}</span>
            {group.file && (
              <>
                {" "}
                <span class="dbb-sub">
                  <FileLink location={group.file} />
                </span>
              </>
            )}
            {group.count > 1 && (
              <>
                {" "}
                <Badge variant="pill" title={`Rendered ${group.count} times`}>
                  ×{group.count}
                </Badge>
              </>
            )}
            {group.params !== undefined && (
              <>
                {" "}
                <Badge variant="pill" title="Parameters passed to the view">
                  {paramsText(group.params)}
                </Badge>
              </>
            )}
            {group.data !== null && group.data !== undefined && (
              <div class="dbb-json">
                <DataTree value={group.data} name="data" path={`view-${group.name}`} />
              </div>
            )}
          </Table.Cell>
          <Table.Cell variant="time">{group.timed ? ms(group.total) : null}</Table.Cell>
        </Table.Row>
      ))}
    </Table>
  );
}
