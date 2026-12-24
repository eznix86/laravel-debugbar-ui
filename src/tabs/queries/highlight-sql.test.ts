import { describe, expect, test } from "vite-plus/test";

import { planPieces, sqlPieces } from "~/tabs/queries/highlight-sql.ts";

describe("colouring SQL", () => {
  test("marks keywords, strings, numbers and parameters", () => {
    const pieces = sqlPieces(`select 'a' from t where id = $1 and n > 5`);

    expect(pieces).toEqual([
      ["keyword", "select"],
      ["", " "],
      ["string", "'a'"],
      ["", " "],
      ["keyword", "from"],
      ["", " t "],
      ["keyword", "where"],
      ["", " id = "],
      ["param", "$1"],
      ["", " "],
      ["keyword", "and"],
      ["", " n > "],
      ["number", "5"],
    ]);
  });

  test("marks a quoted name and a comment", () => {
    const pieces = sqlPieces('"users" -- note');

    expect(pieces).toEqual([
      ["ident", '"users"'],
      ["", " "],
      ["comment", "-- note"],
    ]);
  });
});

describe("colouring a plan line", () => {
  test("a node name is marked and its cost is a comment", () => {
    const pieces = planPieces("  ->  Seq Scan on orders  (cost=0.00..1.00 rows=1 width=4)");

    expect(pieces).toEqual([
      ["", "  ->  "],
      ["node", "Seq Scan on orders"],
      ["comment", "  (cost=0.00..1.00 rows=1 width=4)"],
    ]);
  });

  test("a label is marked and the rest is read as SQL", () => {
    const pieces = planPieces("  Filter: (id = 1)");

    expect(pieces).toEqual([
      ["", "  "],
      ["meta", "Filter:"],
      ["", " (id = "],
      ["number", "1"],
      ["", ")"],
    ]);
  });
});
