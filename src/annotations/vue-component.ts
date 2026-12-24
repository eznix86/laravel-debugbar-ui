import { ancestry, basename, userFile } from "~/annotations/user-file.ts";
import type { ComponentInfo } from "~/types/annotation.ts";

type VueInstance = {
  type?: { __file?: unknown; __name?: string; name?: string };
  parent?: VueInstance | null;
};

export function vueComponent(element: Element): ComponentInfo | null {
  for (const node of ancestry(element)) {
    const start = (node as { __vueParentComponent?: VueInstance }).__vueParentComponent;
    if (!start) continue;
    for (
      let instance: VueInstance | null | undefined = start;
      instance;
      instance = instance.parent
    ) {
      const type = instance.type;
      if (userFile(type?.__file)) {
        return {
          framework: "vue",
          name: type.__name || type.name || basename(type.__file),
          file: type.__file,
        };
      }
    }
    return null;
  }
  return null;
}
