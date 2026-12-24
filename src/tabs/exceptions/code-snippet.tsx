import { Fragment } from "preact";
import { useMemo } from "preact/hooks";
import { splitLines, tokenize } from "~/tabs/highlight.ts";
import type { CodeSample } from "~/types/record.ts";
import { useBar } from "~/use-store.ts";

type Props = { code: CodeSample; open: boolean };

export function CodeSnippet({ code, open }: Props) {
  const { language } = useBar();
  const painted = useMemo(
    () =>
      splitLines(tokenize(code.lines.join("\n"), language.tokens.pattern, language.tokens.kinds)),
    [code, language],
  );
  const width = String(code.start_line + code.lines.length - 1).length;

  return (
    <details class="dbb-code" open={open}>
      <summary>Code</summary>
      <pre>
        {code.lines.map((_, index) => {
          const number = code.start_line + index;
          const failing = number === code.line;
          return (
            <Fragment key={index}>
              {index > 0 && "\n"}
              <span
                class={failing ? "is-line" : undefined}
                aria-current={failing ? "location" : undefined}
              >
                <span class="dbb-code-number">{String(number).padStart(width)}</span>
                {painted[index]?.map(([kind, text]) =>
                  kind ? <span class={`dbb-syn-${kind}`}>{text}</span> : text,
                )}
              </span>
            </Fragment>
          );
        })}
      </pre>
    </details>
  );
}
