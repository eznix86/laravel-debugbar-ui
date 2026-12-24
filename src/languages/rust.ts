import type { Language } from "~/languages/language.ts";

const keywords =
  "as|async|await|break|const|continue|crate|dyn|else|enum|extern|false|fn|for|if|impl|in|let|loop|match|mod|move|mut|pub|ref|return|self|Self|static|struct|super|trait|true|type|unsafe|use|where|while|Some|None|Ok|Err";

export const rust: Language = {
  tokens: {
    pattern: new RegExp(
      [
        "(//[^\\n]*|/\\*[\\s\\S]*?(?:\\*/|$))",
        '(b?r##"[\\s\\S]*?"##|b?r#"[\\s\\S]*?"#|b?r"[^"]*"|b?"(?:[^"\\\\]|\\\\[\\s\\S])*"?|b?\'(?:[^\'\\\\\\n]|\\\\[^\\n]{1,9}?)\')',
        "(#!?\\[[^\\]\\n]*\\]?)",
        "(\\b[a-z_][a-z0-9_]*!(?=\\s*[(\\[{]))",
        "(\\b0x[0-9a-fA-F_]+(?:[iu](?:8|16|32|64|128|size))?\\b|\\b\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?(?:[iu](?:8|16|32|64|128|size)|f32|f64)?\\b)",
        `(\\b(?:${keywords})\\b)`,
      ].join("|"),
      "g",
    ),
    kinds: ["comment", "string", "meta", "macro", "number", "keyword"],
  },
  isAppFile: (path) => !/^[^/]+\/src\//.test(path),
};
