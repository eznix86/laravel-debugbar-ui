import { Fragment } from "preact";
import { loadExtra } from "~/extras.ts";
import { lineLevel } from "~/tabs/logs/line-level.ts";
import { Button } from "~/ui/button.tsx";
import { useBar, useStore } from "~/use-store.ts";

export function LogsTab() {
  const bar = useBar();
  const logs = useStore((state) => state.logs);

  if (!logs) return <p class="dbb-empty">Loading…</p>;

  return (
    <>
      <div class="dbb-toolbar">
        <span class="dbb-note">
          {logs.file} · last {logs.lines.length} lines
        </span>
        <div class="dbb-spacer" />
        <Button size="sm" onClick={() => void loadExtra("logs", bar)}>
          Refresh
        </Button>
      </div>
      <pre class="dbb-block">
        {logs.lines.map((line, index) => (
          <Fragment key={index}>
            {index > 0 && "\n"}
            <span class={lineLevel(line) || undefined}>{line}</span>
          </Fragment>
        ))}
      </pre>
    </>
  );
}
