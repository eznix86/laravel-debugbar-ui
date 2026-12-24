import { useStore } from "~/use-store.ts";
import { planPieces } from "~/tabs/queries/highlight-sql.ts";
import { Painted } from "~/tabs/queries/painted.tsx";
import type { ExplainState } from "~/store/state.ts";
import { Button } from "~/ui/button.tsx";

type Props = { explain: ExplainState; sql: string };

export function ExplainPlan({ explain, sql }: Props) {
  const selected = useStore((state) => state.selected);

  if ("loading" in explain) return <div class="dbb-plan is-loading">Explaining…</div>;
  if ("error" in explain) return <div class="dbb-plan is-error">{explain.error}</div>;

  return (
    <div class="dbb-plan-box">
      <pre class="dbb-plan">
        {explain.plan.map((line, index) => (
          <>
            {index > 0 && "\n"}
            <Painted pieces={planPieces(line)} />
          </>
        ))}
      </pre>
      <form
        class="dbb-visual"
        method="post"
        action="https://explain.dalibo.com/new"
        target="_blank"
      >
        <input type="hidden" name="title" value={`${location.pathname} #${selected}`} />
        <input type="hidden" name="plan" value={explain.plan.join("\n")} />
        <input type="hidden" name="query" value={sql} />
        <Button type="submit" size="sm" title="Sends this plan and SQL to explain.dalibo.com">
          Visual explain ↗
        </Button>
      </form>
    </div>
  );
}
