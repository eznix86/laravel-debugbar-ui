import type { ComponentChildren } from "preact";
import { classes } from "~/ui/classes.ts";

type Props<T extends string> = {
  label: string;
  name: string;
  options: readonly T[];
  value: T;
  onValueChange: (value: T) => void;
  labelled?: boolean;
  children: (option: T) => ComponentChildren;
};

export function ButtonGroup<T extends string>({
  label,
  name,
  options,
  value,
  onValueChange,
  labelled = false,
  children,
}: Props<T>) {
  return (
    <div class={classes("dbb-group", labelled && "is-labelled")} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          type="button"
          key={option}
          class="dbb-icon"
          aria-pressed={value === option}
          aria-label={`${option} ${name}`}
          title={`${label}: ${option}`}
          onClick={() => onValueChange(option)}
        >
          {children(option)}
        </button>
      ))}
    </div>
  );
}
