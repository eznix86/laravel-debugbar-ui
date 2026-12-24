import { ms } from "~/format.ts";
import { FileLink } from "~/tabs/file-link.tsx";
import { CodeSnippet } from "~/tabs/exceptions/code-snippet.tsx";
import { groupExceptions } from "~/tabs/exceptions/group-exceptions.ts";
import { activity, type DebugRecord } from "~/types/record.ts";
import { Badge } from "~/ui/badge.tsx";

export function ExceptionsTab({ record }: { record: DebugRecord }) {
  const groups = groupExceptions(activity(record, "exceptions"));

  return (
    <>
      {groups.map(({ entry, count, type, location, causes }, index) => (
        <div class="dbb-exception" key={index}>
          <div class="dbb-exception-type">
            <span>
              {type}
              {count > 1 && (
                <>
                  {" "}
                  <Badge variant="error" title="Occurrences">
                    {`×${count}`}
                  </Badge>
                </>
              )}
            </span>
            <span class="dbb-time">{ms(entry.at_ms)}</span>
          </div>
          <div class="dbb-exception-message">{entry.message}</div>
          {location && (
            <div class="dbb-sub">
              <FileLink location={location} />
            </div>
          )}
          {entry.code && <CodeSnippet code={entry.code} open={groups.length === 1} />}
          {causes.length > 0 && (
            <ol class="dbb-causes">
              {causes.map((cause, position) => (
                <li key={position}>{cause}</li>
              ))}
            </ol>
          )}
          {entry.trace && entry.trace.length > 0 && (
            <details class="dbb-trace">
              <summary>{`Stack trace (${entry.trace.length})`}</summary>
              <ol>
                {entry.trace.map((frame, position) => (
                  <li key={position}>
                    <span class="dbb-mono">{frame.function}</span>{" "}
                    <FileLink location={frame.location} />
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>
      ))}
    </>
  );
}
