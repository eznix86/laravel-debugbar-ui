import { Icon } from "~/ui/icon.tsx";
import type { IconName } from "~/ui/icons.ts";

type Props = { kind: string; name: string; icon?: string };

export function KindIcon({ kind, name, icon = kind }: Props) {
  return (
    <>
      <span class={`dbb-tl-icon is-${kind}`} title={name}>
        <Icon name={`kind-${icon}` as IconName} />
      </span>
      <span class="dbb-tl-sr">{name}</span>
    </>
  );
}
