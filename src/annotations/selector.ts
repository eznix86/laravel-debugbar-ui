import type { ElementInfo } from "~/types/annotation.ts";

const generatedClass = /[[\]:/()]|^(css|sc|jsx|svelte)-|^(?=.*\d)(?=.*[a-z])\w{7,}$/i;
const stableAttributes = ["data-testid", "data-test", "name", "aria-label", "role"];

type Segment = { text: string; absolute: boolean };

function unique(selector: string, scope: Document): boolean {
  try {
    return scope.querySelectorAll(selector).length === 1;
  } catch {
    return false;
  }
}

function segment(node: Element, scope: Document): Segment {
  const tag = node.localName;
  if (node.id && unique(`#${CSS.escape(node.id)}`, scope)) {
    return { text: `#${CSS.escape(node.id)}`, absolute: true };
  }
  const siblings = node.parentElement
    ? [...node.parentElement.children].filter((item) => item.localName === tag)
    : [node];
  for (const name of stableAttributes) {
    const value = node.getAttribute(name);
    if (!value) continue;
    const text = `${tag}[${name}="${CSS.escape(value)}"]`;
    if (unique(text, scope)) return { text, absolute: true };
    if (siblings.filter((item) => item.getAttribute(name) === value).length === 1) {
      return { text, absolute: false };
    }
  }
  return {
    text: siblings.length > 1 ? `${tag}:nth-of-type(${siblings.indexOf(node) + 1})` : tag,
    absolute: false,
  };
}

export function selectorOf(element: Element, scope: Document = document): string {
  if (element === scope.documentElement) return "html";
  const parts: string[] = [];
  for (
    let node: Element | null = element;
    node && node !== scope.documentElement;
    node = node.parentElement
  ) {
    const { text, absolute } = segment(node, scope);
    parts.unshift(text);
    if (
      absolute ||
      node === scope.body ||
      (parts.length >= 3 && unique(parts.join(" > "), scope))
    ) {
      break;
    }
  }
  return parts.join(" > ");
}

export const textOf = (element: Element): string =>
  ((element as HTMLElement).innerText ?? element.textContent ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

export const elementInfo = (element: Element): ElementInfo => ({
  tag: element.localName,
  text: textOf(element),
  id: element.id || null,
  classes: [...element.classList].filter((name) => !generatedClass.test(name)).slice(0, 6),
});
