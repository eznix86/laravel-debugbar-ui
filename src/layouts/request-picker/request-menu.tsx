import type { RefObject } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { historyItems, type Step } from "~/layouts/request-picker/history-items.ts";
import { HistoryRow } from "~/layouts/request-picker/history-row.tsx";
import { placeMenu, samePlacement, type Placement } from "~/layouts/request-picker/place-menu.ts";
import { Button } from "~/ui/button.tsx";
import { classes } from "~/ui/classes.ts";
import { SearchInput } from "~/ui/search-input.tsx";
import { Select } from "~/ui/select.tsx";
import { useBar, useStore } from "~/use-store.ts";

type Props = {
  trigger: RefObject<HTMLButtonElement | null>;
  onClose: (focusTrigger: boolean) => void;
  onChoose: (id: number | null) => void;
};

const kinds = ["", "GET", "POST", "PUT", "PATCH", "DELETE", "CLI", "JOB"];

const steps: Record<string, Step> = { ArrowDown: 1, ArrowUp: -1, Home: "first", End: "last" };

export function RequestMenu({ trigger, onClose, onChoose }: Props) {
  const { history, store } = useBar();
  useStore((current) => current.revision);
  const { state } = store;
  const dock = useStore((current) => current.dock);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  const { error, loading, more, method, ip, here, confirmClear } = state.history;
  const items = historyItems(state);
  const active = items.some((item) => item.id === state.active) ? state.active : null;

  useLayoutEffect(() => {
    const field = menu.current?.querySelector<HTMLInputElement>(".dbb-menu-search");
    const focused = (field?.getRootNode() as ShadowRoot | Document | undefined)?.activeElement;
    if (!field || focused?.matches(".dbb-menu-search, .dbb-menu-filters input")) return;
    field.focus({ preventScroll: true });
    field.setSelectionRange(field.value.length, field.value.length);
  });

  useLayoutEffect(() => {
    list.current?.querySelector(".is-active")?.scrollIntoView({ block: "nearest" });
  }, [active, items.length]);

  useLayoutEffect(() => {
    const box = trigger.current?.getBoundingClientRect();
    if (!box) return;
    const next = placeMenu(box, window.innerHeight, dock);
    if (!samePlacement(placement, next)) setPlacement(next);
  });

  function keyDown(event: KeyboardEvent) {
    if (event.key in steps) {
      event.preventDefault();
      history.move(steps[event.key]);
    } else if (event.key === "Enter") {
      event.preventDefault();
      onChoose(state.active);
    } else if (event.key === "Escape") {
      event.stopPropagation();
      onClose(true);
    } else if (event.key === "Tab") onClose(false);
  }

  return (
    <div
      ref={menu}
      class={classes("dbb-menu", placement && (placement.below ? "is-below" : "is-above"))}
      style={placement ? `max-height:${placement.maxHeight}px` : undefined}
    >
      <SearchInput
        class="dbb-menu-search"
        role="combobox"
        placeholder={here ? "This page only" : "Search URIs, * for any text"}
        value={state.menuQuery}
        disabled={here}
        aria-label="Search history"
        aria-expanded={true}
        aria-controls="dbb-request-list"
        aria-activedescendant={active === null ? "" : `dbb-request-${active}`}
        onInput={(event) => history.setQuery(event.currentTarget.value)}
        onKeyDown={keyDown}
      />
      <div class="dbb-menu-filters">
        <Select
          aria-label="Method or kind"
          value={method}
          onChange={(event) => void history.setMethod(event.currentTarget.value)}
        >
          {kinds.map((value) => (
            <option key={value} value={value}>
              {value || "All kinds"}
            </option>
          ))}
        </Select>
        <SearchInput
          placeholder="IP"
          aria-label="Filter by IP"
          value={ip}
          onInput={(event) => history.setIp(event.currentTarget.value)}
        />
        <Button size="sm" pressed={here} onClick={() => void history.toggleHere()}>
          This page
        </Button>
        <div class="dbb-spacer" />
        {error !== "forbidden" && (
          <Button
            size="sm"
            variant={confirmClear ? "danger" : "default"}
            onClick={() => void history.clear()}
          >
            {confirmClear ? "Click to confirm" : "Clear"}
          </Button>
        )}
      </div>
      <div
        class="dbb-menu-list"
        id="dbb-request-list"
        role="listbox"
        aria-label="History"
        ref={list}
      >
        {error === "forbidden" ? (
          <p class="dbb-empty">History is not available from this address.</p>
        ) : items.length ? (
          items.map((item) => (
            <HistoryRow
              key={item.id}
              item={item}
              active={item.id === state.active}
              selected={item.id === state.selected}
              onChoose={onChoose}
            />
          ))
        ) : (
          <p class="dbb-empty">{loading ? "Loading…" : "No requests match."}</p>
        )}
        {more && !error && (
          <Button class="dbb-more-history" onClick={() => void history.load(true)}>
            {loading ? "Loading…" : "Load more"}
          </Button>
        )}
      </div>
    </div>
  );
}
