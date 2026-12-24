import { ms } from "~/format.ts";
import { FileLink } from "~/tabs/file-link.tsx";
import { CallStack } from "~/tabs/queries/call-stack.tsx";
import { CopySqlButton } from "~/tabs/queries/copy-sql-button.tsx";
import { ExplainPlan } from "~/tabs/queries/explain-plan.tsx";
import { createQueryActions, rowKey } from "~/tabs/queries/query-actions.ts";
import { ResultTable } from "~/tabs/queries/result-table.tsx";
import { SqlCode } from "~/tabs/queries/sql-code.tsx";
import type { Query } from "~/types/record.ts";
import { classes } from "~/ui/classes.ts";
import { Button } from "~/ui/button.tsx";
import { Table } from "~/ui/table.tsx";
import { useBar, useStore } from "~/use-store.ts";
import { useMemo } from "preact/hooks";

type Props = { query: Query; index: number; longest: number; member?: boolean };

export function QueryRow({ query, index, longest, member = false }: Props) {
  const { store, api, features } = useBar();
  const actions = useMemo(() => createQueryActions(store, api), [store, api]);
  const key = useStore((state) => rowKey(state.selected, index));
  const format = useStore((state) => state.formatSql);
  const explain = useStore((state) => state.explains.get(key));
  const rows = useStore((state) => state.results.get(key));
  const share = ((query.duration_ms / longest) * 100).toFixed(1);
  const origin = query.origin ?? query.location;
  const frames = query.backtrace ?? [];

  return (
    <Table.Row class={classes("dbb-query", member && "is-member", query.slow && "is-slow")}>
      <Table.Cell variant="time">
        {ms(query.duration_ms)}
        <span class="dbb-duration" style={`--dbb-share:${share}%`} aria-hidden="true" />
      </Table.Cell>
      <Table.Cell class="dbb-query-sql">
        {!member && <SqlCode sql={query.sql} format={format} />}
        {query.bindings.length > 0 && (
          <div class="dbb-sub">bindings: {query.bindings.join(", ")}</div>
        )}
        <div class="dbb-sub">
          {`${query.connection} · `}
          <FileLink location={origin} />
          {query.origin && query.origin !== query.location && (
            <>
              {" "}
              <span class="dbb-dim">
                built at <FileLink location={query.location} />
              </span>
            </>
          )}
          {query.duplicate && (
            <>
              {" "}
              <span class="dbb-flag">duplicate</span>
            </>
          )}
          {query.bindings_hidden && (
            <>
              {" "}
              <span class="dbb-flag is-muted" title="Laravel hid at least one bound value">
                values hidden
              </span>
            </>
          )}
          {query.slow && (
            <>
              {" "}
              <span class="dbb-flag is-error">slow</span>
            </>
          )}
        </div>
        {frames.length > 1 && <CallStack frames={frames} />}
        {explain && <ExplainPlan explain={explain} sql={query.sql} />}
        {rows && <ResultTable result={rows} />}
      </Table.Cell>
      <Table.Cell class="dbb-actions">
        <CopySqlButton sql={query.sql} />
        {query.explainable && features.active("explain") && (
          <>
            {" "}
            <Button pressed={Boolean(explain)} onClick={() => void actions.toggleExplain(index)}>
              Explain
            </Button>
          </>
        )}
        {query.runnable && features.active("query_result") && (
          <>
            {" "}
            <Button pressed={Boolean(rows)} onClick={() => void actions.toggleRows(index)}>
              Run
            </Button>
          </>
        )}
      </Table.Cell>
    </Table.Row>
  );
}
