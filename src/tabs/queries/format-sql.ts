const clauses =
  /\s+(from|where|order by|group by|having|limit|offset|values|returning|on conflict|set|union(?: all)?|(?:inner |left |right |full |cross )?join)\b/gi;

export function formatSql(sql: string): string {
  return sql
    .split(/('(?:[^']|'')*'|"(?:[^"]|"")*")/)
    .map((part, index) =>
      index % 2 ? part : part.replace(clauses, "\n$1").replace(/\s+(and|or)\s+/gi, "\n  $1 "),
    )
    .join("");
}
