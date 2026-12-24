import { levels, filterMessages } from "~/tabs/messages/filter-messages.ts";
import { MessageRow } from "~/tabs/messages/message-row.tsx";
import type { DebugRecord } from "~/types/record.ts";
import { SearchInput } from "~/ui/search-input.tsx";
import { Select } from "~/ui/select.tsx";
import { Table } from "~/ui/table.tsx";
import { useBar, useStore } from "~/use-store.ts";

export function MessagesTab({ record }: { record: DebugRecord }) {
  const { store } = useBar();
  const filter = useStore((state) => state.filter);
  const selected = useStore((state) => state.selected);

  if (!record.messages.length) return <p class="dbb-empty">No messages.</p>;

  const rows = filterMessages(record.messages, filter);

  return (
    <>
      <div class="dbb-toolbar">
        <SearchInput
          placeholder="Search messages"
          aria-label="Search messages"
          value={filter.q}
          onInput={(event) => store.setFilter({ q: event.currentTarget.value })}
        />
        <Select
          aria-label="Level"
          value={filter.level}
          onChange={(event) => store.setFilter({ level: event.currentTarget.value })}
        >
          <option value="">All levels</option>
          {levels.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </Select>
      </div>
      {rows.length ? (
        <Table>
          {rows.map(({ message, index }) => (
            <MessageRow key={index} message={message} rowKey={`${selected}:${index}`} />
          ))}
        </Table>
      ) : (
        <p class="dbb-empty">No messages match.</p>
      )}
    </>
  );
}
