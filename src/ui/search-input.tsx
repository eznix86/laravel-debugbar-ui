import type { InputHTMLAttributes, TargetedEvent } from "preact";
import { classes } from "~/ui/classes.ts";

type Props = Omit<InputHTMLAttributes, "type" | "class" | "onInput" | "role"> & {
  role?: "searchbox" | "combobox";
  "aria-label": string;
  class?: string;
  onInput?: (event: TargetedEvent<HTMLInputElement, Event>) => void;
};

export function SearchInput({ class: className, ...rest }: Props) {
  return <input {...(rest as object)} type="search" class={classes("dbb-input", className)} />;
}
