import type { RowsState } from "~/store/state.ts";
import { Table } from "~/ui/table.tsx";

const cell = (value: unknown) => {
  if (value === null) return <span class="dbb-json-null">null</span>;
  if (typeof value === "object") return JSON.stringify(value);
  return value === undefined ? "" : String(value as string | number | boolean);
};

export function ResultTable({ result }: { result: RowsState }) {
  if ("loading" in result) return <div class="dbb-plan is-loading">Running…</div>;
  if ("error" in result) return <div class="dbb-plan is-error">{result.error}</div>;
  if (!result.rows.length) return <div class="dbb-plan">No rows.</div>;
  const count = result.rows.length;

  return (
    <div class="dbb-result">
      <Table head={result.columns}>
        {result.rows.map((row, index) => (
          <tr key={index}>
            {row.map((value, column) => (
              <td key={column}>{cell(value)}</td>
            ))}
          </tr>
        ))}
      </Table>
      <p class="dbb-note">
        {count} row{count === 1 ? "" : "s"}
        {count === 100 ? ", first 100 only" : ""}
      </p>
    </div>
  );
}
