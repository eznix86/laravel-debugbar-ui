import { Button } from "~/ui/button.tsx";
import { useCopy, type Copier } from "~/ui/use-copy.ts";

type Props = { sql: string; copier?: Copier };

export function CopySqlButton({ sql, copier }: Props) {
  const { copied, copy } = useCopy(copier);

  return (
    <Button onClick={(event) => void copy(sql, event.currentTarget)}>
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}
