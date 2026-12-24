import { isMasked } from "~/tabs/request/request-facts.ts";
import type { Pairs } from "~/types/record.ts";
import { Table } from "~/ui/table.tsx";

type Props = { heading: string; pairs: Pairs | undefined; masked?: boolean };

export function PairsTable({ heading, pairs, masked = false }: Props) {
  if (!pairs?.length) return null;

  return (
    <>
      <h3 class="dbb-heading">{heading}</h3>
      <Table>
        {pairs.map(([name, value], index) => (
          <Table.Row key={index}>
            <Table.Header>{name}</Table.Header>
            <Table.Cell>
              <code class={masked && isMasked(value) ? "dbb-masked" : undefined}>{value}</code>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table>
    </>
  );
}
