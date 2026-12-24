import { useMemo } from "preact/hooks";
import { QueriesToolbar } from "~/tabs/queries/queries-toolbar.tsx";
import { QueryRow } from "~/tabs/queries/query-row.tsx";
import { longestTime, queryItems } from "~/tabs/queries/group-queries.ts";
import { QueryGroup } from "~/tabs/queries/query-group.tsx";
import { connectionsOf, duplicatesOf, emptyText, summaryText } from "~/tabs/queries/query-view.ts";
import type { DebugRecord } from "~/types/record.ts";
import { Table } from "~/ui/table.tsx";
import { useStore } from "~/use-store.ts";

export function QueriesTab({ record }: { record: DebugRecord }) {
  const onlyDuplicates = useStore((state) => state.onlyDuplicates);
  const connection = useStore((state) => state.connection);
  const order = useStore((state) => state.sortQueries);
  const { queries } = record;
  const items = useMemo(
    () => queryItems(queries, { onlyDuplicates, connection, order }),
    [queries, onlyDuplicates, connection, order],
  );
  const longest = longestTime(items);

  if (!queries.length) return <p class="dbb-empty">{emptyText(record)}</p>;

  return (
    <>
      <QueriesToolbar
        summary={summaryText(record)}
        connections={connectionsOf(queries)}
        hasDuplicates={duplicatesOf(queries) > 0}
      />
      {!items.length && <p class="dbb-empty">No queries match.</p>}
      <div class="dbb-queries">
        <Table>
          {items.map((item) =>
            item.kind === "single" ? (
              <QueryRow
                key={item.row.index}
                query={item.row.query}
                index={item.row.index}
                longest={longest}
              />
            ) : (
              <QueryGroup
                key={`group:${item.anchor}`}
                group={item}
                order={order}
                longest={longest}
              />
            ),
          )}
        </Table>
      </div>
    </>
  );
}
