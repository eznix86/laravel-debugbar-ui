import { tokenize, type Piece } from "~/tabs/highlight.ts";

const keywords =
  "select|from|where|and|or|not|in|is|null|insert|into|values|update|set|delete|join|left|right|inner|outer|full|cross|on|as|order|by|group|having|limit|offset|returning|conflict|do|nothing|distinct|case|when|then|else|end|asc|desc|union|all|exists|like|ilike|between|true|false|count|sum|avg|min|max|with|default|excluded|create|table|index|drop|alter|primary|key|references|using|lateral|filter|over|partition|coalesce|cast|interval";

const sqlTokens = new RegExp(
  `(--[^\\n]*|/\\*[\\s\\S]*?(?:\\*/|$))|('(?:[^']|'')*'?)|("(?:[^"]|"")*"?|\`[^\`]*\`?)|(\\$\\d+|\\?)|(\\b\\d+(?:\\.\\d+)?\\b)|(\\b(?:${keywords})\\b)`,
  "gi",
);

const kinds = ["comment", "string", "ident", "param", "number", "keyword"];

const filled = (pieces: Piece[]): Piece[] => pieces.filter(([, text]) => text !== "");

export const sqlPieces = (sql: string): Piece[] => tokenize(sql, sqlTokens, kinds);

export function planPieces(line: string): Piece[] {
  const label = line.match(/^(\s*)([A-Z][A-Za-z ]*:)(\s.*)$/);
  if (label) return filled([["", label[1]], ["meta", label[2]], ...sqlPieces(label[3])]);
  const node = line.match(/^(\s*(?:->\s*)?)(.*?)(\s*\((?:cost|actual)=.*)?$/) ?? [];
  return filled([
    ["", node[1] ?? ""],
    ["node", node[2] ?? ""],
    ["comment", node[3] ?? ""],
  ]);
}
