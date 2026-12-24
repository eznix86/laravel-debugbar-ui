import { ms } from "~/format.ts";
import { percent, type Repeat } from "~/tabs/timeline/tree.ts";

export function Repeats({ repeats, total }: { repeats: Repeat[]; total: number }) {
  if (!repeats.length) return null;

  return (
    <ul class="dbb-tl-repeats">
      {repeats.map((group) => (
        <li key={group.label}>
          <i class={`dbb-swatch is-${group.kind}`} />
          <span class="dbb-tl-name" title={group.label}>
            {group.label}
          </span>
          <span class="dbb-tl-ms">
            {`${group.count}×, ${ms(group.total)} total, ${percent(group.total, total)}`}
          </span>
        </li>
      ))}
    </ul>
  );
}
