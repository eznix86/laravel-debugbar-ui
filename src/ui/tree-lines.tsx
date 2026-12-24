import { classes } from "~/ui/classes.ts";
import { Icon } from "~/ui/icon.tsx";

type Props = {
  lines: string[];
  parent: boolean;
  open: boolean;
  label: string;
  onToggle?: () => void;
};

export function TreeLines({ lines, parent, open, label, onToggle }: Props) {
  return (
    <span class="dbb-tl-tree">
      {lines.map((line, index) => (
        <span key={index} class={classes("dbb-tl-guide", line)} />
      ))}
      <span class={classes("dbb-tl-slot", parent && open && "is-open")}>
        {parent && (
          <button
            type="button"
            class="dbb-tl-toggle"
            aria-expanded={open}
            aria-label={`${open ? "Collapse" : "Expand"} ${label}`}
            onClick={onToggle}
          >
            <Icon name={open ? "down" : "right"} />
          </button>
        )}
      </span>
    </span>
  );
}
