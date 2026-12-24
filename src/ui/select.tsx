import type { ComponentChildren, TargetedEvent } from "preact";
import { classes } from "~/ui/classes.ts";

type Props = {
  "aria-label": string;
  value?: string;
  disabled?: boolean;
  class?: string;
  children: ComponentChildren;
  onChange?: (event: TargetedEvent<HTMLSelectElement, Event>) => void;
};

export function Select({ class: className, children, ...rest }: Props) {
  return (
    <select {...rest} class={classes("dbb-select", className)}>
      {children}
    </select>
  );
}
