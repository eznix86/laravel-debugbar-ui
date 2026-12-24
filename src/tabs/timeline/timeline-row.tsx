import { useMemo } from "preact/hooks";
import { ms, statusClass, tokenCount } from "~/format.ts";
import { aiMediaKind } from "~/tabs/ai/ai-spans.ts";
import { aiMediaKinds, timelineKinds } from "~/tabs/kinds.ts";
import { useExternal, type External } from "~/tabs/timeline/external.ts";
import { percent, selfTime, type FlatRow } from "~/tabs/timeline/tree.ts";
import { classes } from "~/ui/classes.ts";
import { Icon } from "~/ui/icon.tsx";
import { KindIcon } from "~/ui/kind-icon.tsx";
import { useStore } from "~/use-store.ts";

type Props = {
  row: FlatRow;
  total: number;
  slowest: boolean;
  inLabel: External<ReadonlySet<string>>;
};

export function TimelineRow({ row, total, slowest, inLabel }: Props) {
  const { node, key, lines, open } = row;
  const { item, children } = node;
  const selected = useStore((state) => state.timelineRow === key);
  const placed = useExternal(inLabel, (keys) => keys.has(key));
  const self = useMemo(() => selfTime(item, children), [item, children]);
  const start = (item.start_ms / total) * 100;
  const width = (item.duration_ms / total) * 100;
  const duration = ms(item.duration_ms);
  const mediaKind = aiMediaKind(item.ai);
  const iconName = mediaKind
    ? aiMediaKinds[mediaKind]
    : item.kind === "request"
      ? item.label
      : timelineKinds[item.kind as keyof typeof timelineKinds];

  const time = (
    <span class="dbb-tl-time">
      <span class="dbb-tl-ms">
        {duration}
        {item.tokens ? <span class="dbb-tl-tok">{` · ${tokenCount(item.tokens)} tok`}</span> : null}
      </span>
      {self !== null && <span class="dbb-tl-self">{`self ${ms(self)}`}</span>}
      {slowest && (
        <span class="dbb-tl-slowest" title="Slowest">
          Slowest
        </span>
      )}
    </span>
  );

  return (
    <div
      class={classes("dbb-tl-row", item.error && "is-failed", selected && "is-selected")}
      tabIndex={0}
      data-tip=""
      data-row={key}
    >
      <span class="dbb-tl-label">
        <span class="dbb-tl-tree">
          {lines.map((line, index) => (
            <span key={index} class={classes("dbb-tl-guide", line)} />
          ))}
          <span class={classes("dbb-tl-slot", children.length > 0 && open && "is-open")}>
            {children.length > 0 && (
              <button
                type="button"
                class="dbb-tl-toggle"
                aria-expanded={open}
                aria-label={`${open ? "Collapse" : "Expand"} ${item.label}`}
              >
                <Icon name={open ? "down" : "right"} />
              </button>
            )}
          </span>
        </span>
        <KindIcon kind={item.kind} icon={mediaKind} name={iconName ?? item.label} />
        {item.chips && (
          <>
            <span class="dbb-tl-chip">{item.chips.method}</span>
            <span class={`dbb-status ${statusClass(item.chips.status)}`}>{item.chips.status}</span>
          </>
        )}
        <span class="dbb-tl-name">{item.label}</span>
        {item.detail && (
          <span class={classes("dbb-tl-detail", item.kind === "query" && "is-code")}>
            {item.detail}
          </span>
        )}
        {item.driver && <span class="dbb-tl-driver">{item.driver}</span>}
        {placed && !item.dot && time}
      </span>
      <div class="dbb-tl-track">
        {item.dot ? (
          <span
            class={`dbb-tl-bar is-${item.kind} is-dot`}
            style={`left:clamp(4px, ${start}%, calc(100% - 4px))`}
          />
        ) : (
          <>
            <span
              class={`dbb-tl-bar is-${item.kind}`}
              style={`left:${start}%;width:max(2px, ${width}%)`}
            />
            {!placed && time}
            <span class="dbb-tl-edge is-left" hidden>
              {`‹ ${duration}`}
            </span>
            <span class="dbb-tl-edge is-right" hidden>
              {`${duration} ›`}
            </span>
          </>
        )}
      </div>
      <div class="dbb-tl-percent">{item.dot ? "" : percent(item.duration_ms, total)}</div>
    </div>
  );
}
