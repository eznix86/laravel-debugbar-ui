import type { ButtonHTMLAttributes, ComponentChildren } from "preact";
import { classes } from "~/ui/classes.ts";
import { Icon } from "~/ui/icon.tsx";
import type { IconName } from "~/ui/icons.ts";

type Variant = "default" | "danger" | "brand" | "floating";
type Size = "base" | "sm";

type Shared = Omit<ButtonHTMLAttributes, "size" | "icon" | "loading" | "class" | "children"> & {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  loading?: boolean;
  pressed?: boolean;
  class?: string;
};

export type ButtonProps = Shared &
  ({ children: ComponentChildren } | { children?: undefined; "aria-label": string });

const names = {
  brand: "dbb-brand",
  floating: "dbb-minimized",
  danger: "dbb-action is-danger",
  default: "dbb-action",
} as const;

export function Button({
  variant = "default",
  size = "base",
  icon,
  loading = false,
  disabled = false,
  pressed,
  class: className,
  children,
  ...rest
}: ButtonProps) {
  const iconOnly = icon !== undefined && children === undefined;
  const base = iconOnly && variant === "default" ? "dbb-icon" : names[variant];
  return (
    <button
      type="button"
      {...rest}
      class={classes(base, size === "sm" && !iconOnly && "is-small", className)}
      disabled={disabled || loading}
      aria-pressed={pressed}
      data-pressed={pressed === undefined ? undefined : String(pressed)}
      data-loading={loading ? "true" : undefined}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
