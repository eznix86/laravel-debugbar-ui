import type { Language } from "~/languages/language.ts";

const keywords =
  "break|case|chan|const|continue|default|defer|else|fallthrough|for|func|go|goto|if|import|interface|map|package|range|return|select|struct|switch|type|var|true|false|nil|iota";

export const go: Language = {
  tokens: {
    pattern: new RegExp(
      [
        "(//[^\\n]*|/\\*[\\s\\S]*?(?:\\*/|$))",
        "(`[^`]*`?|\"(?:[^\"\\\\\\n]|\\\\.)*\"?|'(?:[^'\\\\\\n]|\\\\[^\\n]{1,9}?)')",
        "(\\b0[xX][0-9a-fA-F_]+\\b|\\b\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?i?\\b)",
        `(\\b(?:${keywords})\\b)`,
      ].join("|"),
      "g",
    ),
    kinds: ["comment", "string", "number", "keyword"],
  },
  isAppFile: (path) => !/^[^./][^/]*\.[^/]*\//.test(path),
};
