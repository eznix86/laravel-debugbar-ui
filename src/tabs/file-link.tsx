import { sourceOf } from "~/editor.ts";
import { useCopy, type Copier } from "~/ui/use-copy.ts";
import { useBar, useStore } from "~/use-store.ts";

type Props = { location: string; copier?: Copier };

export function FileLink({ location, copier }: Props) {
  const { boot, language } = useBar();
  const chosen = useStore((state) => state.editor);
  const { copied, copy } = useCopy(copier);
  const source = sourceOf(location, { chosen, bootEditor: boot.editor, root: boot.root, language });
  const flag = copied ? "true" : undefined;

  if (source.kind === "text") return <span>{source.label}</span>;
  if (source.kind === "path") {
    return (
      <button
        type="button"
        class="dbb-path"
        data-copied={flag}
        title="Copy the path"
        onClick={(event) => void copy(source.copy, event.currentTarget)}
      >
        {source.label}
      </button>
    );
  }
  return (
    <a
      class="dbb-link"
      href={source.url}
      data-copied={flag}
      title={`Open in ${source.editor}. Alt+click to copy the path.`}
      onClick={(event) => {
        if (!event.altKey) return;
        event.preventDefault();
        void copy(source.copy, event.currentTarget);
      }}
    >
      {source.label}
    </a>
  );
}
