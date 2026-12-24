import { timelineKinds } from "~/tabs/kinds.ts";
import { zooms, type Zoom } from "~/store/settings.ts";
import { Button } from "~/ui/button.tsx";
import { Icon } from "~/ui/icon.tsx";
import type { IconName } from "~/ui/icons.ts";

type Props = {
  kinds: string[];
  queriesHere: boolean;
  zoom: Zoom;
  onZoom: (zoom: Zoom) => void;
};

export function TimelineHead({ kinds, queriesHere, zoom, onZoom }: Props) {
  return (
    <div class="dbb-tl-head">
      <div class="dbb-tl-legend">
        {kinds.map((kind) => (
          <span key={kind}>
            <span class={`dbb-tl-icon is-${kind}`}>
              <Icon name={`kind-${kind}` as IconName} />
            </span>
            {timelineKinds[kind as keyof typeof timelineKinds]}
          </span>
        ))}
      </div>
      {!queriesHere && <span class="dbb-note">Queries are in the Queries tab</span>}
      <div class="dbb-tl-zoom" role="group" aria-label="Timeline zoom">
        {zooms.map((value) => (
          <Button key={value} size="sm" pressed={zoom === value} onClick={() => onZoom(value)}>
            {`${value}x`}
          </Button>
        ))}
      </div>
    </div>
  );
}
