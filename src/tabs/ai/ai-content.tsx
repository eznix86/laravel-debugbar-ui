import type { AiContent as Content, AiPart } from "~/types/record.ts";
import { CopyButton } from "~/ui/copy-button.tsx";

type Props = { content: Content; labelled: boolean };

const textOf = (value: unknown): string =>
  typeof value === "string" ? value : JSON.stringify(value, null, 2);

function Side({ name, parts, labelled }: { name: string; parts: AiPart[]; labelled: boolean }) {
  return (
    <section class="dbb-ai-side">
      <h4>{name}</h4>
      {parts.length === 0 && <p class="dbb-ai-none">Not recorded</p>}
      {parts.map((part, index) => (
        <div key={index} class="dbb-ai-part">
          {labelled && <h5>{part.label}</h5>}
          <pre tabIndex={0}>{textOf(part.value)}</pre>
          <CopyButton text={textOf(part.value)} />
        </div>
      ))}
    </section>
  );
}

export function AiContent({ content, labelled }: Props) {
  const { earlier = 0, input, output } = content;

  return (
    <>
      {earlier > 0 && (
        <p class="dbb-ai-none">
          {earlier === 1
            ? "1 earlier message was also sent. It is in the calls above."
            : `${earlier} earlier messages were also sent. They are in the calls above.`}
        </p>
      )}
      <div class="dbb-ai-sides">
        <Side name="Input" parts={input} labelled={labelled} />
        <Side name="Output" parts={output} labelled={labelled} />
      </div>
    </>
  );
}
