import type { ComponentChildren, HTMLAttributes } from "preact";
import { classes } from "~/ui/classes.ts";

type Variant = "count" | "pill" | "error";

type Props = Omit<HTMLAttributes<HTMLSpanElement>, "class"> & {
  variant?: Variant;
  class?: string;
  children: ComponentChildren;
};

const names = { count: "dbb-badge", pill: "dbb-pill", error: "dbb-pill is-error" } as const;

export function Badge({ variant = "count", class: className, children, ...rest }: Props) {
  return (
    <span {...rest} class={classes(names[variant], className)}>
      {children}
    </span>
  );
}
