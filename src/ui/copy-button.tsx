import type { ComponentChildren } from "preact";
import { Button } from "~/ui/button.tsx";
import { useCopy, type Copier } from "~/ui/use-copy.ts";

type Props = {
  text: string;
  copier?: Copier;
  children?: ComponentChildren;
};

export function CopyButton({ text, copier, children = "Copy" }: Props) {
  const { copied, copy } = useCopy(copier);

  return (
    <Button
      size="sm"
      data-copied={copied ? "true" : undefined}
      onClick={(event) => void copy(text, event.currentTarget)}
    >
      {children}
    </Button>
  );
}
