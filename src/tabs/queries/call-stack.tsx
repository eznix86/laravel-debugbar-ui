import { FileLink } from "~/tabs/file-link.tsx";

export function CallStack({ frames }: { frames: string[] }) {
  return (
    <details class="dbb-trace">
      <summary>Call stack ({frames.length})</summary>
      <ol>
        {frames.map((frame, index) => (
          <li key={index}>
            <FileLink location={frame} />
          </li>
        ))}
      </ol>
    </details>
  );
}
