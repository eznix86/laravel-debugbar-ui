import type { Ref } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Point } from "~/layouts/annotation-layer/place.ts";
import { useBar } from "~/use-store.ts";
import type { PopupState } from "~/types/annotation.ts";

type Props = {
  popup: PopupState;
  position: Point | null;
  popupRef: Ref<HTMLDivElement>;
  onLayout: () => void;
};

export function Popup({ popup, position, popupRef, onLayout }: Props) {
  const { annotations } = useBar();
  const [error, setError] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const editing = popup.annotation !== null;

  useEffect(() => field.current?.focus({ preventScroll: true }), []);
  useLayoutEffect(onLayout, [error]);

  async function run(action: () => Promise<string | null>) {
    const message = await action();
    if (message) setError(message);
  }

  const save = () => run(() => annotations.save(field.current?.value ?? ""));

  return (
    <div
      class="dbb-popup"
      role="dialog"
      aria-label="Annotation"
      ref={popupRef}
      style={position ? `left:${position.left}px;top:${position.top}px` : undefined}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
        if (!(event.target instanceof HTMLTextAreaElement)) return;
        event.preventDefault();
        void save();
      }}
    >
      <code class="dbb-popup-selector" title={popup.selector}>
        {popup.selector}
      </code>
      <textarea
        class="dbb-popup-note"
        rows={4}
        placeholder="What should change here?"
        aria-label="Note"
        ref={field}
        defaultValue={popup.annotation?.note ?? ""}
      />
      <p class="dbb-popup-error" hidden={error === null}>
        {error}
      </p>
      <div class="dbb-popup-actions">
        {editing && (
          <>
            <button
              type="button"
              class="dbb-popup-button is-danger"
              onClick={() => void run(annotations.deletePopup)}
            >
              Delete
            </button>
            <button
              type="button"
              class="dbb-popup-button"
              onClick={() => void run(annotations.resolvePopup)}
            >
              Resolve
            </button>
          </>
        )}
        <span class="dbb-popup-spacer" />
        <button type="button" class="dbb-popup-button" onClick={annotations.closePopup}>
          Cancel
        </button>
        <button
          type="button"
          class="dbb-popup-button is-primary"
          title="Cmd or Ctrl + Enter"
          onClick={() => void save()}
        >
          Save
        </button>
      </div>
    </div>
  );
}
