import { FileLink } from "~/tabs/file-link.tsx";
import { groupKey, membersOf, type Group } from "~/tabs/queries/group-queries.ts";
import { QueryRow } from "~/tabs/queries/query-row.tsx";
import { SqlCode } from "~/tabs/queries/sql-code.tsx";
import { ms } from "~/format.ts";
import { longestOf, type Order } from "~/tabs/queries/query-view.ts";
import { Badge } from "~/ui/badge.tsx";
import { classes } from "~/ui/classes.ts";
import { Icon } from "~/ui/icon.tsx";
import { Table } from "~/ui/table.tsx";
import { useBar, useStore } from "~/use-store.ts";

type Props = { group: Group; order: Order; longest: number };

export function QueryGroup({ group, order, longest }: Props) {
  const { store } = useBar();
  const key = useStore((state) => groupKey(state.selected, group.anchor));
  const open = useStore((state) => state.openGroups.has(key));
  const format = useStore((state) => state.formatSql);
  const count = group.rows.length;
  const members = open ? membersOf(group, order) : [];
  const inner = open ? longestOf(members.map((row) => row.query)) : 1;

  return (
    <>
      <Table.Row class={classes("dbb-query", "is-repeat", group.slow && "is-slow")}>
        <Table.Cell variant="time">
          {ms(group.total)}
          <span
            class="dbb-duration"
            style={`--dbb-share:${((group.total / longest) * 100).toFixed(1)}%`}
            aria-hidden="true"
          />
        </Table.Cell>
        <Table.Cell class="dbb-query-sql">
          <div class="dbb-repeat-head">
            <button
              type="button"
              class="dbb-repeat-toggle"
              aria-expanded={open}
              title={`${open ? "Hide" : "Show"} the ${count} queries`}
              onClick={() => store.toggleGroup(key)}
            >
              <Icon name={open ? "down" : "right"} />
              <Badge>{`×${count}`}</Badge>
            </button>
            <SqlCode sql={group.sql} format={format} />
          </div>
          <div class="dbb-sub">
            {`same query, ${group.sameValues ? "same" : "other"} values`}
            {group.origin && (
              <>
                {" · "}
                <FileLink location={group.origin} />
              </>
            )}
            {group.duplicates > 0 && (
              <>
                {" "}
                <span class="dbb-flag">{`${group.duplicates} ${group.duplicates === 1 ? "duplicate" : "duplicates"}`}</span>
              </>
            )}
            {group.slow && (
              <>
                {" "}
                <span class="dbb-flag is-error">slow</span>
              </>
            )}
          </div>
        </Table.Cell>
        <Table.Cell class="dbb-actions" />
      </Table.Row>
      {members.map(({ query, index }) => (
        <QueryRow key={index} query={query} index={index} longest={inner} member />
      ))}
    </>
  );
}
