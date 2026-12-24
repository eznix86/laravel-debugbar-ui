import { Button } from "~/ui/button.tsx";
import { useCopy, type Copier } from "~/ui/use-copy.ts";

type Props = {
  label: string;
  load: () => Promise<string | null>;
  copier?: Copier;
  disabled?: boolean;
};

export function CopyMarkdownButton({ label, load, copier, disabled }: Props) {
  const { copied, copy } = useCopy(copier);

  async function click(button: HTMLButtonElement) {
    const text = await load();
    if (text !== null) await copy(text, button);
  }

  return (
    <Button size="sm" disabled={disabled} onClick={(event) => void click(event.currentTarget)}>
      {copied ? "Copied" : label}
    </Button>
  );
}
