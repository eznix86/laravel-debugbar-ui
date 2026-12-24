import type { Language } from "~/languages/language.ts";
import { go } from "~/languages/go.ts";
import { rust } from "~/languages/rust.ts";

export const neutral: Language = {
  tokens: {
    pattern: new RegExp(
      [
        "(//[^\\n]*|/\\*[\\s\\S]*?(?:\\*/|$))",
        "(\"(?:[^\"\\\\\\n]|\\\\.)*\"?|'(?:[^'\\\\\\n]|\\\\[^\\n]{1,9}?)')",
        "(\\b\\d[\\d_]*(?:\\.\\d[\\d_]*)?\\b)",
      ].join("|"),
      "g",
    ),
    kinds: ["comment", "string", "number"],
  },
  isAppFile: (path) => rust.isAppFile(path) && go.isAppFile(path),
};
