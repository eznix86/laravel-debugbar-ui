import { reactComponent } from "~/annotations/react-component.ts";
import { svelteComponent } from "~/annotations/svelte-component.ts";
import { vueComponent } from "~/annotations/vue-component.ts";
import type { ComponentInfo } from "~/types/annotation.ts";

const adapters = [vueComponent, svelteComponent, reactComponent];

export function componentOf(element: Element): ComponentInfo | null {
  for (const adapter of adapters) {
    try {
      const found = adapter(element);
      if (found) return found;
    } catch {
      continue;
    }
  }
  return null;
}
