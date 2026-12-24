import { textOf } from "~/annotations/selector.ts";
import type { Annotation } from "~/types/annotation.ts";

const firstWord = (text: string): string => text.split(" ")[0];

export function resolveElement(
  item: Pick<Annotation, "selector" | "element">,
  host: Element | null,
  scope: Document = document,
): Element | null {
  const { tag, text } = item.element ?? {};
  const usable = (element: Element | null): element is Element =>
    element !== null && element !== host && (!tag || element.localName === tag);
  let found: Element | null = null;
  try {
    found = scope.querySelector(item.selector);
  } catch {
    found = null;
  }
  if (usable(found) && (!text || textOf(found) === text)) return found;
  const anchor = item.selector.split(" > ")[0];
  let area: ParentNode = scope;
  try {
    if (anchor.startsWith("#")) area = scope.querySelector(anchor) ?? scope;
  } catch {
    area = scope;
  }
  const same =
    tag && text
      ? [...area.querySelectorAll(tag)].filter(
          (element) => usable(element) && textOf(element) === text,
        )
      : [];
  if (same.length === 1) return same[0];
  return usable(found) && firstWord(textOf(found)) === firstWord(text ?? "") ? found : null;
}
