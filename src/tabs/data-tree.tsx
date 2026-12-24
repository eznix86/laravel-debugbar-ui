import type { ComponentChildren } from "preact";
import { useBar } from "~/use-store.ts";

type Props = { value: unknown; name: string | number; path: string };

function Leaf({ name, children }: { name: string | number; children: ComponentChildren }) {
  return (
    <div class="dbb-json-leaf">
      <span class="dbb-json-key">{name}</span>
      {children}
    </div>
  );
}

export function DataTree({ value, name, path }: Props) {
  const { store } = useBar();

  if (value === null || typeof value !== "object") {
    const type = value === null ? "null" : typeof value;
    return (
      <Leaf name={name}>
        <span class={`dbb-json-${type}`}>
          {type === "string" ? `"${String(value)}"` : String(value)}
        </span>
      </Leaf>
    );
  }

  const array = Array.isArray(value);
  const entries: [string | number, unknown][] = array
    ? value.map((item, index) => [index, item])
    : Object.entries(value);
  if (!entries.length) {
    return (
      <Leaf name={name}>
        <span class="dbb-json-meta">{array ? "[]" : "{}"}</span>
      </Leaf>
    );
  }

  return (
    <details
      open={store.isOpen(path)}
      onToggle={(event) => store.setOpen(path, event.currentTarget.open)}
    >
      <summary>
        <span class="dbb-json-key">{name}</span>
        <span class="dbb-json-meta">{array ? `[${entries.length}]` : `{${entries.length}}`}</span>
      </summary>
      <div class="dbb-json-children">
        {entries.map(([child, item]) => (
          <DataTree key={child} value={item} name={child} path={`${path}.${child}`} />
        ))}
      </div>
    </details>
  );
}
