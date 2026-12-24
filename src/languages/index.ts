import type { Language } from "~/languages/language.ts";
import { go } from "~/languages/go.ts";
import { neutral } from "~/languages/neutral.ts";
import { rust } from "~/languages/rust.ts";

const known: Record<string, Language> = { rust, go };

export function languageFor(name: unknown): Language {
  return typeof name === "string" && Object.hasOwn(known, name) ? known[name] : neutral;
}
