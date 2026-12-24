import { ancestry, basename, userFile } from "~/annotations/user-file.ts";
import type { ComponentInfo } from "~/types/annotation.ts";

type SvelteNode = { __svelte_meta?: { loc?: { file?: unknown } } };

export function svelteComponent(element: Element): ComponentInfo | null {
  for (const node of ancestry(element)) {
    const file = (node as SvelteNode).__svelte_meta?.loc?.file;
    if (userFile(file)) return { framework: "svelte", name: basename(file), file };
  }
  return null;
}
