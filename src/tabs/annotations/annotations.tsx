import { orderedAnnotations, pendingCount } from "~/annotations/order.ts";
import { AnnotationRow } from "~/tabs/annotations/annotation-row.tsx";
import { CopyMarkdownButton } from "~/tabs/annotations/copy-markdown-button.tsx";
import { Button } from "~/ui/button.tsx";
import type { Copier } from "~/ui/use-copy.ts";
import { useBar, useStore } from "~/use-store.ts";

export function AnnotationsTab({ copier }: { copier?: Copier }) {
  const { annotations } = useBar();
  const items = useStore((state) => state.annotations);
  const pending = pendingCount(items);
  const resolved = items.length - pending;
  const summary = `${pending} pending${resolved > 0 ? `, ${resolved} resolved` : ""}`;

  return (
    <>
      <div class="dbb-toolbar">
        <span class="dbb-note">{summary}</span>
        <div class="dbb-spacer" />
        <CopyMarkdownButton
          label="Copy pending as markdown"
          disabled={pending === 0}
          load={() => annotations.markdown()}
          copier={copier}
        />
        <Button size="sm" onClick={() => void annotations.load()}>
          Refresh
        </Button>
      </div>
      {items.length ? (
        <div class="dbb-annotation-list">
          {orderedAnnotations(items).map((item) => (
            <AnnotationRow key={item.id} item={item} copier={copier} />
          ))}
        </div>
      ) : (
        <p class="dbb-empty">
          No annotations yet. Press Annotate, then click an element on the page.
        </p>
      )}
    </>
  );
}
