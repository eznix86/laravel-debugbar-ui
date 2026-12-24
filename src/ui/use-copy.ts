import { useEffect, useRef, useState } from "preact/hooks";
import { copyText } from "~/copy-text.ts";

export type Copier = (text: string, within: Node) => Promise<boolean>;

export const copyHere: Copier = (text, within) => copyText(text, { within });

const showFor = 1200;

export function useCopy(copier: Copier = copyHere) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy(text: string, within: Node): Promise<void> {
    if (!(await copier(text, within))) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), showFor);
  }

  return { copied, copy };
}
