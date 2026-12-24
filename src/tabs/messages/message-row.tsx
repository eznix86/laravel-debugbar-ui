import { fieldsText } from "~/tabs/fields-text.ts";
import { FileLink } from "~/tabs/file-link.tsx";
import { isLong } from "~/tabs/messages/filter-messages.ts";
import { DataTree } from "~/tabs/data-tree.tsx";
import { ms } from "~/format.ts";
import type { Message } from "~/types/record.ts";
import { Table } from "~/ui/table.tsx";
import { useBar, useStore } from "~/use-store.ts";

const joined = (text: string, separator: string) => (text ? `${text}${separator}` : "");

type Props = { message: Message; rowKey: string };

export function MessageRow({ message, rowKey }: Props) {
  const { store } = useBar();
  const open = useStore((state) => state.longMessages.has(rowKey));
  const long = isLong(message);
  const text = [message.target, fieldsText(message.fields)].filter(Boolean).join(" · ");

  return (
    <Table.Row>
      <Table.Cell variant="time">{ms(message.at_ms)}</Table.Cell>
      <Table.Cell class="dbb-level-cell">
        <span class={`dbb-level is-${message.level.toLowerCase()}`}>{message.level}</span>
      </Table.Cell>
      <Table.Cell>
        {message.message && (
          <div class={long && !open ? "dbb-message is-clamped" : "dbb-message"}>
            {message.message}
          </div>
        )}
        {long && (
          <button
            type="button"
            class="dbb-more"
            aria-expanded={open}
            onClick={() => store.toggleLongMessage(rowKey)}
          >
            {open ? "Show less" : "Show more"}
          </button>
        )}
        {message.value !== null && message.value !== undefined && (
          <div class="dbb-json">
            <DataTree
              value={message.value}
              name={message.target === "dump" ? "dump" : "value"}
              path={`dump-${rowKey}`}
            />
          </div>
        )}
        <div class="dbb-sub">
          {message.location ? joined(text, " · ") : text}
          {message.location && <FileLink location={message.location} />}
        </div>
      </Table.Cell>
    </Table.Row>
  );
}
