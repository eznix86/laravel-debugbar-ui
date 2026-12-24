import { ms } from "~/format.ts";
import { ForgetButton } from "~/tabs/activity/forget-button.tsx";
import { forgetTarget } from "~/tabs/activity/forget-target.ts";
import { fieldsText } from "~/tabs/fields-text.ts";
import { activity, type DebugRecord } from "~/types/record.ts";
import { Table } from "~/ui/table.tsx";

type Props = { record: DebugRecord; kind: string };

export function ActivityTab({ record, kind }: Props) {
  return (
    <Table>
      {activity(record, kind).map((entry, index) => {
        const target = forgetTarget(entry);
        return (
          <Table.Row key={index}>
            <Table.Cell variant="time">{ms(entry.at_ms)}</Table.Cell>
            <Table.Cell>
              {entry.message}
              {entry.fields.length > 0 && <div class="dbb-sub">{fieldsText(entry.fields)}</div>}
            </Table.Cell>
            <Table.Cell class="dbb-actions">
              {target && <ForgetButton target={target} />}
            </Table.Cell>
            <Table.Cell variant="time">
              {entry.duration_ms == null ? null : ms(entry.duration_ms)}
            </Table.Cell>
          </Table.Row>
        );
      })}
    </Table>
  );
}
