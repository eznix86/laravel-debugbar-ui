import { useBar, useStore } from "~/use-store.ts";
import type { Order } from "~/tabs/queries/query-view.ts";
import { Button } from "~/ui/button.tsx";
import { ButtonGroup } from "~/ui/button-group.tsx";
import { Select } from "~/ui/select.tsx";

type Props = { summary: string; connections: string[]; hasDuplicates: boolean };

const orders = ["time", "duration"] as const satisfies readonly Order[];

export function QueriesToolbar({ summary, connections, hasDuplicates }: Props) {
  const { store } = useBar();
  const onlyDuplicates = useStore((state) => state.onlyDuplicates);
  const connection = useStore((state) => state.connection);
  const format = useStore((state) => state.formatSql);
  const order = useStore((state) => state.sortQueries);

  return (
    <div class="dbb-toolbar">
      <span class="dbb-note">{summary}</span>
      <div class="dbb-spacer" />
      {connections.length > 1 && (
        <Select
          aria-label="Connection"
          value={connections.includes(connection) ? connection : ""}
          onChange={(event) => store.setConnection(event.currentTarget.value)}
        >
          <option value="">All connections</option>
          {connections.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      )}
      {hasDuplicates && (
        <Button pressed={onlyDuplicates} onClick={() => store.setOnlyDuplicates(!onlyDuplicates)}>
          Duplicates only
        </Button>
      )}
      <Button pressed={format} onClick={() => store.setFormatSql(!format)}>
        Format SQL
      </Button>
      <ButtonGroup
        label="Order"
        name="sort"
        options={orders}
        value={order}
        onValueChange={(value) => store.setSort(value)}
        labelled
      >
        {(option) => <span>{option === "time" ? "In order" : "Slowest"}</span>}
      </ButtonGroup>
    </div>
  );
}
