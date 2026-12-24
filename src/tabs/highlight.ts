export type Piece = [kind: string, text: string];

export function tokenize(text: string, pattern: RegExp, kinds: readonly string[]): Piece[] {
  const pieces: Piece[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (!match[0]) continue;
    if (match.index > last) pieces.push(["", text.slice(last, match.index)]);
    pieces.push([kinds[match.slice(1).findIndex((group) => group !== undefined)], match[0]]);
    last = match.index + match[0].length;
  }
  if (last < text.length) pieces.push(["", text.slice(last)]);
  return pieces;
}

export function splitLines(pieces: Piece[]): Piece[][] {
  const lines: Piece[][] = [[]];
  for (const [kind, text] of pieces) {
    text.split("\n").forEach((part, index) => {
      if (index) lines.push([]);
      if (part) lines[lines.length - 1].push([kind, part]);
    });
  }
  return lines;
}
