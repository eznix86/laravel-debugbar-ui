import { dotted } from "~/format.ts";
import { AiContent } from "~/tabs/ai/ai-content.tsx";
import { aiDuration, aiKind, aiMedia, aiMediaKind, aiNotes, aiUsage } from "~/tabs/ai/ai-spans.ts";
import { aiMediaKinds, timelineKinds } from "~/tabs/kinds.ts";
import type { FlatRow } from "~/tabs/timeline/tree.ts";
import type { AiSpan } from "~/types/record.ts";
import { Button } from "~/ui/button.tsx";
import { classes } from "~/ui/classes.ts";
import { KindIcon } from "~/ui/kind-icon.tsx";
import { Table } from "~/ui/table.tsx";
import { TreeLines } from "~/ui/tree-lines.tsx";

type Props = {
  row: FlatRow<AiSpan>;
  spans: AiSpan[];
  shown: boolean;
  onToggle: () => void;
  onShow: () => void;
};

const continued = (line: string): string =>
  line === "is-elbow" || line === "is-line" ? "is-line" : "";

function source(span: AiSpan, parent: AiSpan | undefined): string {
  const provider = span.provider === parent?.provider ? null : span.provider;
  return dotted(provider, span.model === span.name ? null : span.model);
}

function iconName(span: AiSpan): string {
  const media = aiMediaKind(span.kind);
  if (media) return aiMediaKinds[media];
  return aiMedia(span) ? span.name : timelineKinds[aiKind(span)];
}

export function AiRow({ row, spans, shown, onToggle, onShow }: Props) {
  const { node, lines, open } = row;
  const span = node.item;
  const { content } = span;
  const parent = node.children.length > 0;
  const guides = [...lines.map(continued), parent && open ? "is-line" : ""];
  const usage = aiUsage(spans, node.index);
  const notes = aiNotes(spans, node.index);
  const from = source(span, span.parent == null ? undefined : spans[span.parent]);

  return (
    <>
      <Table.Row
        class={classes(span.error && "is-failed", content && shown && "is-shown")}
        style={`--dbb-ai-depth:${lines.length}`}
      >
        <Table.Cell>
          <TreeLines
            lines={lines}
            parent={parent}
            open={open}
            label={span.name}
            onToggle={onToggle}
          />
          <span class="dbb-ai-call">
            <KindIcon kind={aiKind(span)} icon={aiMediaKind(span.kind)} name={iconName(span)} />
            <span class="dbb-tl-name">{span.name}</span>
            {from && <span class="dbb-tl-driver">{from}</span>}
          </span>
        </Table.Cell>
        <Table.Cell>
          <span class="dbb-ai-notes">
            {notes}
            {content && (
              <Button
                size="sm"
                aria-expanded={shown}
                aria-label={`${shown ? "Hide" : "Show"} the input and output of ${span.name}`}
                onClick={onShow}
              >
                {shown ? "Hide" : "Show"}
              </Button>
            )}
          </span>
          {span.error && <div class="dbb-ai-error">{span.error}</div>}
        </Table.Cell>
        <Table.Cell>{usage?.input_tokens || ""}</Table.Cell>
        <Table.Cell>{usage?.output_tokens || ""}</Table.Cell>
        <Table.Cell>{aiDuration(span)}</Table.Cell>
      </Table.Row>
      {content && shown && (
        <Table.Row class="dbb-ai-content" style={`--dbb-ai-depth:${lines.length}`}>
          <Table.Cell colSpan={5}>
            <span class="dbb-tl-tree">
              {guides.map((line, index) => (
                <span key={index} class={classes("dbb-tl-guide", line)} />
              ))}
            </span>
            <AiContent content={content} labelled={span.kind !== "tool"} />
          </Table.Cell>
        </Table.Row>
      )}
    </>
  );
}
