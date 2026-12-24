import { useMemo } from "preact/hooks";
import { formatSql } from "~/tabs/queries/format-sql.ts";
import { sqlPieces } from "~/tabs/queries/highlight-sql.ts";
import { Painted } from "~/tabs/queries/painted.tsx";

type Props = { sql: string; format: boolean };

export function SqlCode({ sql, format }: Props) {
  const pieces = useMemo(() => sqlPieces(format ? formatSql(sql) : sql), [sql, format]);

  return (
    <code class="dbb-sql">
      <Painted pieces={pieces} />
    </code>
  );
}
