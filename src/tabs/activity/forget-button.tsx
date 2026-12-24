import { forgetId, type ForgetTarget } from "~/tabs/activity/forget-target.ts";
import { Button } from "~/ui/button.tsx";
import { useBar, useStore } from "~/use-store.ts";

const resultText = (result: boolean | string): string =>
  result === true ? "Forgotten" : result === false ? "Not in cache" : result;

export function ForgetButton({ target }: { target: ForgetTarget }) {
  const { api, store } = useBar();
  const id = forgetId(target);
  const result = useStore((state) => state.forgotten.get(id)) as boolean | string | undefined;

  if (result !== undefined) return <span class="dbb-note">{resultText(result)}</span>;

  return (
    <Button
      size="sm"
      onClick={async () => store.setForgotten(id, await api.forget(target.store, target.key))}
    >
      Forget
    </Button>
  );
}
