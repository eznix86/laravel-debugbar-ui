import { dotted } from "~/format.ts";
import { AiCalls } from "~/tabs/ai/ai-calls.tsx";
import { aiDuration, aiEntryFacts, aiKind, aiMedia, aiMediaKind } from "~/tabs/ai/ai-spans.ts";
import { aiMediaKinds, timelineKinds } from "~/tabs/kinds.ts";
import type { AiSpan } from "~/types/record.ts";
import { classes } from "~/ui/classes.ts";
import { KindIcon } from "~/ui/kind-icon.tsx";

export function AiEntry({ spans, index }: { spans: AiSpan[]; index: number }) {
  const span = spans[index];
  const facts = aiEntryFacts(spans, index);
  const kind = aiKind(span);
  const mediaKind = aiMediaKind(span.kind);

  return (
    <section class={classes("dbb-ai-run", span.error && "is-failed")}>
      <header>
        <KindIcon
          kind={kind}
          icon={mediaKind}
          name={
            mediaKind ? aiMediaKinds[mediaKind] : aiMedia(span) ? span.name : timelineKinds.agent
          }
        />
        <strong class="dbb-ai-name">{span.name}</strong>
        <span class="dbb-tl-driver">{dotted(span.provider, span.model)}</span>
        <span class="dbb-tl-ms">{aiDuration(span)}</span>
      </header>
      {facts.length > 0 && (
        <dl>
          {facts.map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {span.error && <div class="dbb-ai-error">{span.error}</div>}
      <AiCalls spans={spans} index={index} />
    </section>
  );
}
