import { statusOf } from "~/format.ts";
import { rowTime, rowTitle, type HistoryItem } from "~/layouts/request-picker/history-items.ts";
import { Badge } from "~/ui/badge.tsx";
import { classes } from "~/ui/classes.ts";
import { Icon } from "~/ui/icon.tsx";
import { useBar } from "~/use-store.ts";

type Props = {
  item: HistoryItem;
  active: boolean;
  selected: boolean;
  onChoose: (id: number) => void;
};

export function HistoryRow({ item, active, selected, onChoose }: Props) {
  const { boot } = useBar();
  const redirected = Array.isArray(boot.stacked) && boot.stacked.includes(item.id);

  return (
    <div
      class={classes("dbb-option", active && "is-active")}
      role="option"
      id={`dbb-request-${item.id}`}
      aria-selected={selected}
      onClick={() => onChoose(item.id)}
    >
      {item.loading ? (
        <span class="dbb-option-uri is-loading">Loading…</span>
      ) : (
        <>
          <span class={`dbb-status ${statusOf(item)}`}>{item.status}</span>
          <span class="dbb-option-method">{item.method}</span>
          <span class="dbb-option-uri" title={rowTitle(item)}>
            {item.uri}
          </span>
          <span class="dbb-option-badges">
            {redirected && (
              <Badge variant="pill" title="Redirected to this page">
                redirect
              </Badge>
            )}
            {item.exceptions ? (
              <Badge variant="error" title="Exceptions">
                {`${item.exceptions} err`}
              </Badge>
            ) : null}
            {item.queries ? (
              <Badge variant="pill" title="Queries">
                {`${item.queries} sql`}
              </Badge>
            ) : null}
          </span>
          <span class="dbb-option-time">{rowTime(item)}</span>
          <span class="dbb-option-check">{selected && <Icon name="check" />}</span>
        </>
      )}
    </div>
  );
}
