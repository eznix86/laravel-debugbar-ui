import { ancestry, userFile } from "~/annotations/user-file.ts";
import type { ComponentInfo } from "~/types/annotation.ts";

type Fiber = {
  type?: unknown;
  return?: Fiber | null;
  _debugStack?: { stack?: string };
  _debugSource?: { fileName?: string };
};

const wrapper = /(Provider|Consumer|Context|Boundary)$|^(Anonymous|ForwardRef|Memo)$/;
const stackFrame = /^\s*(?:at\s+)?(?:([\w$.]+)\s*[@(]\s*)?\(?(https?:\/\/[^\s)]+?):\d+:\d+\)?\s*$/;

type Named = { displayName?: string; name?: string; render?: unknown; type?: unknown };

function reactName(type: unknown): string {
  if (typeof type === "function") return (type as Named).displayName || (type as Named).name || "";
  if (type && typeof type === "object") {
    const named = type as Named;
    return named.displayName || reactName(named.render) || reactName(named.type);
  }
  return "";
}

function fiberOf(element: Element): Fiber | null {
  for (const node of ancestry(element)) {
    const key = Object.keys(node).find(
      (name) => name.startsWith("__reactFiber$") || name.startsWith("__reactInternalInstance$"),
    );
    if (key) return (node as unknown as Record<string, Fiber>)[key];
  }
  return null;
}

function fromStack(element: Element): ComponentInfo | null {
  for (let fiber = fiberOf(element); fiber; fiber = fiber.return ?? null) {
    for (const line of fiber._debugStack?.stack?.split("\n") ?? []) {
      const match = stackFrame.exec(line);
      if (!match?.[1] || !userFile(match[2])) continue;
      return {
        framework: "react",
        name: match[1].split(".").pop()!,
        file: new URL(match[2]).pathname,
      };
    }
  }
  return null;
}

export function reactComponent(element: Element): ComponentInfo | null {
  const found = fromStack(element);
  if (found) return found;
  for (let fiber = fiberOf(element); fiber; fiber = fiber.return ?? null) {
    const name = reactName(fiber.type);
    const file = fiber._debugSource?.fileName ?? null;
    if (!name || wrapper.test(name) || (file && !userFile(file))) continue;
    return { framework: "react", name, file };
  }
  return null;
}
