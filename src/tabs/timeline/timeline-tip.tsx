import { Fragment } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { sqlPieces } from "~/tabs/queries/highlight-sql.ts";
import { Painted } from "~/tabs/queries/painted.tsx";
import { useExternal, type External } from "~/tabs/timeline/external.ts";
import { placeTip } from "~/tabs/timeline/layout-math.ts";
import type { TimelineItem } from "~/tabs/timeline/timeline-item.ts";
import { tipRows } from "~/tabs/timeline/tip-rows.ts";
import { classes } from "~/ui/classes.ts";

export type TipTarget = { row: Element; item: TimelineItem; self: number | null };

export function TimelineTip({ source }: { source: External<TipTarget | null> }) {
  const target = useExternal(source, (value) => value);
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const tip = box.current;
    const bar = target?.row.querySelector(".dbb-tl-bar");
    const label = target?.row.querySelector(".dbb-tl-label");
    if (!tip || !bar || !label) return;
    const { left, top } = placeTip(
      bar.getBoundingClientRect(),
      tip.getBoundingClientRect(),
      label.getBoundingClientRect().right,
      { width: window.innerWidth, height: window.innerHeight },
    );
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }, [target]);

  const item = target?.item;

  return (
    <div class="dbb-tip" role="tooltip" ref={box} hidden={!target}>
      {item && target && (
        <>
          <strong class="dbb-tip-title">
            {item.sql ? (
              <code class="dbb-sql">
                <Painted pieces={sqlPieces(item.sql)} />
              </code>
            ) : (
              <>
                {item.label}
                {item.detail && (
                  <>
                    {" "}
                    <span class={classes("dbb-tl-detail", item.kind === "query" && "is-code")}>
                      {item.detail}
                    </span>
                  </>
                )}
              </>
            )}
            {item.driver && (
              <>
                {" "}
                <span class="dbb-tl-driver">{item.driver}</span>
              </>
            )}
          </strong>
          <dl>
            {tipRows(item, target.self).map(([key, value], index) => (
              <Fragment key={index}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </Fragment>
            ))}
          </dl>
        </>
      )}
    </div>
  );
}
