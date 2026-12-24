import type { ComponentChildren, HTMLAttributes, TdHTMLAttributes } from "preact";
import { classes } from "~/ui/classes.ts";

type TableProps = Omit<HTMLAttributes<HTMLTableElement>, "class"> & {
  class?: string;
  head?: string[];
  children: ComponentChildren;
};

export function Table({ class: className, head, children, ...rest }: TableProps) {
  return (
    <table {...rest} class={classes("dbb-table", className)}>
      {head && (
        <thead>
          <tr>
            {head.map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>{children}</tbody>
    </table>
  );
}

type RowProps = Omit<HTMLAttributes<HTMLTableRowElement>, "class"> & {
  class?: string;
  children: ComponentChildren;
};

function Row({ class: className, children, ...rest }: RowProps) {
  return (
    <tr {...rest} class={className}>
      {children}
    </tr>
  );
}

type CellProps = Omit<TdHTMLAttributes<HTMLTableCellElement>, "class"> & {
  variant?: "default" | "time";
  class?: string;
  children?: ComponentChildren;
};

function Cell({ variant = "default", class: className, children, ...rest }: CellProps) {
  return (
    <td {...rest} class={classes(variant === "time" && "dbb-time", className)}>
      {children}
    </td>
  );
}

type HeaderProps = Omit<HTMLAttributes<HTMLTableCellElement>, "class"> & {
  class?: string;
  children: ComponentChildren;
};

function Header({ class: className, children, ...rest }: HeaderProps) {
  return (
    <th {...rest} scope="row" class={className}>
      {children}
    </th>
  );
}

Table.Row = Row;
Table.Header = Header;
Table.Cell = Cell;
