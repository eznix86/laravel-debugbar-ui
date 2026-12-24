export const basename = (file: string): string =>
  String(file)
    .split(/[\\/]/)
    .pop()!
    .replace(/\.[^.]+$/, "");

export const userFile = (file: unknown): file is string =>
  typeof file === "string" && file !== "" && !file.includes("node_modules");

export function* ancestry(element: Element): Generator<Element> {
  for (let node: Element | null = element; node; node = node.parentElement) yield node;
}
