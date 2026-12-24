import { useStore } from "~/use-store.ts";

export function ConfigTab() {
  const config = useStore((state) => state.config);

  return <pre class="dbb-block">{config?.lines.join("\n") ?? ""}</pre>;
}
