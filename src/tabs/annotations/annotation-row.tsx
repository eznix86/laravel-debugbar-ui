import { annotationNumber, isPending } from "~/annotations/order.ts";
import { CopyMarkdownButton } from "~/tabs/annotations/copy-markdown-button.tsx";
import { FileLink } from "~/tabs/file-link.tsx";
import type { Annotation } from "~/types/annotation.ts";
import { Button } from "~/ui/button.tsx";
import { classes } from "~/ui/classes.ts";
import type { Copier } from "~/ui/use-copy.ts";
import { useBar, useStore } from "~/use-store.ts";

type Props = { item: Annotation; copier?: Copier };

export function AnnotationRow({ item, copier }: Props) {
  const { annotations } = useBar();
  const items = useStore((state) => state.annotations);
  const pending = isPending(item);
  const gone = pending && item.path === annotations.page().pathname && !annotations.resolve(item);
  const files = [item.page_file, item.view_file].filter(Boolean) as string[];

  return (
    <div class={classes("dbb-annotation", !pending && "is-resolved")}>
      <span class="dbb-annotation-number">{annotationNumber(items, item)}</span>
      <div class="dbb-annotation-main">
        <div class="dbb-annotation-note">{item.note}</div>
        <div class="dbb-annotation-line">
          <code>{item.path}</code> <code>{item.selector}</code>
        </div>
        {item.component?.name && (
          <div class="dbb-annotation-line">
            {item.component.name}
            {item.component.file && (
              <>
                {" "}
                <FileLink location={item.component.file} />
              </>
            )}
          </div>
        )}
        {files.map((file) => (
          <div class="dbb-annotation-line" key={file}>
            <FileLink location={file} />
          </div>
        ))}
        {gone && (
          <div class="dbb-annotation-line is-missing">The element is not on this page anymore.</div>
        )}
      </div>
      <div class="dbb-annotation-actions">
        <Button size="sm" onClick={() => void annotations.toggle(item)}>
          {pending ? "Resolve" : "Reopen"}
        </Button>
        <CopyMarkdownButton
          label="Copy"
          load={() => annotations.markdown(item.id)}
          copier={copier}
        />
        <Button size="sm" variant="danger" onClick={() => void annotations.remove(item)}>
          Delete
        </Button>
      </div>
    </div>
  );
}
