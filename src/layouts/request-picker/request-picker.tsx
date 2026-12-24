import { useEffect, useRef } from "preact/hooks";
import { RequestMenu } from "~/layouts/request-picker/request-menu.tsx";
import { RequestSummary } from "~/layouts/request-picker/request-summary.tsx";
import { selectedRecord } from "~/store/state.ts";
import { Icon } from "~/ui/icon.tsx";
import { useBar, useStore } from "~/use-store.ts";

export function RequestPicker() {
  const { history } = useBar();
  const record = useStore(selectedRecord);
  const open = useStore((state) => state.menu);
  const count = useStore((state) => state.order.length);
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const focusTrigger = () => queueMicrotask(() => trigger.current?.focus());
  const close = (focus: boolean) => {
    history.close();
    if (focus) focusTrigger();
  };
  const choose = (id: number | null) => {
    if (id === null) return;
    void history.choose(id);
    focusTrigger();
  };

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (picker.current && !event.composedPath().includes(picker.current)) history.close();
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open, history]);

  const label = record ? `Request ${record.method} ${record.uri}, ${record.status}` : "Request";

  return (
    <div class="dbb-picker" ref={picker}>
      <button
        type="button"
        ref={trigger}
        class="dbb-picker-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => (open ? close(true) : void history.open())}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          void history.open();
        }}
      >
        <span class="dbb-meta">
          {record ? <RequestSummary record={record} /> : <span>Loading…</span>}
        </span>
        {count > 1 && <span class="dbb-count">{count}</span>}
        <Icon name="chevrons" />
      </button>
      {open && <RequestMenu trigger={trigger} onClose={close} onChoose={choose} />}
    </div>
  );
}
