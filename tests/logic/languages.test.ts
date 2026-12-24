import { describe, expect, test } from "vite-plus/test";

import { go } from "~/languages/go.ts";
import { languageFor } from "~/languages/index.ts";
import type { Language } from "~/languages/language.ts";
import { neutral } from "~/languages/neutral.ts";
import { rust } from "~/languages/rust.ts";

function kindOf(language: Language, text: string) {
  const match = [...text.matchAll(language.tokens.pattern)][0];
  if (!match) return undefined;
  return language.tokens.kinds[match.slice(1).findIndex((group) => group !== undefined)];
}

describe("choosing a language", () => {
  test.each([
    ["rust", rust],
    ["go", go],
    [undefined, neutral],
    ["python", neutral],
    ["constructor", neutral],
    [42, neutral],
  ])("the name %s gives the expected language", (name, expected) => {
    const language = languageFor(name);

    expect(language).toBe(expected);
  });
});

describe("code colors", () => {
  test.each([
    ["rust", rust, "fn main() {}", "keyword"],
    ["go", go, "func main() {}", "keyword"],
    ["rust", rust, "println!(x)", "macro"],
    ["rust", rust, "#[derive(Debug)]", "meta"],
    ["neutral", neutral, "fn main() {}", undefined],
    ["neutral", neutral, "func main() {}", undefined],
    ["rust", rust, "// note", "comment"],
    ["go", go, "// note", "comment"],
    ["neutral", neutral, "// note", "comment"],
    ["rust", rust, '"text"', "string"],
    ["go", go, "`raw`", "string"],
    ["neutral", neutral, '"text"', "string"],
    ["neutral", neutral, "42", "number"],
    ["go", go, "42", "number"],
  ])("%s colors %s as %s", (_label, language, text, expected) => {
    const kind = kindOf(language, text);

    expect(kind).toBe(expected);
  });
});

describe("which files belong to the app", () => {
  test.each([
    ["rust", rust, "src/main.rs", true],
    ["rust", rust, "tokio-1.0.0/src/task.rs", false],
    ["go", go, "handlers/orders.go", true],
    ["go", go, "github.com/acme/lib/file.go", false],
    ["neutral", neutral, "handlers/orders.go", true],
    ["neutral", neutral, "tokio-1.0.0/src/task.rs", false],
    ["neutral", neutral, "github.com/acme/lib/file.go", false],
  ])("%s says %s is in the app: %s", (_label, language, path, expected) => {
    const inApp = language.isAppFile(path);

    expect(inApp).toBe(expected);
  });
});
