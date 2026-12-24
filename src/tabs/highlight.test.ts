import { describe, expect, test } from "vite-plus/test";

import { splitLines, tokenize } from "~/tabs/highlight.ts";

const pattern = /(\/\/[^\n]*)|(\b\d+\b)/g;
const kinds = ["comment", "number"];

describe("tokenize", () => {
  test("splits text into plain and coloured pieces", () => {
    const pieces = tokenize("let x = 42; // five", pattern, kinds);

    expect(pieces).toEqual([
      ["", "let x = "],
      ["number", "42"],
      ["", "; "],
      ["comment", "// five"],
    ]);
  });

  test("text with no match is one plain piece", () => {
    const pieces = tokenize("plain", pattern, kinds);

    expect(pieces).toEqual([["", "plain"]]);
  });

  test("empty text has no pieces", () => {
    const pieces = tokenize("", pattern, kinds);

    expect(pieces).toEqual([]);
  });
});

describe("splitLines", () => {
  test("keeps the colour of a piece that crosses a line break", () => {
    const lines = splitLines([["comment", "a\nb"]]);

    expect(lines).toEqual([[["comment", "a"]], [["comment", "b"]]]);
  });

  test("an empty line has no pieces", () => {
    const lines = splitLines([["", "a\n\nb"]]);

    expect(lines).toEqual([[["", "a"]], [], [["", "b"]]]);
  });
});
