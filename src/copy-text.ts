export type ClipboardLike = { writeText: (text: string) => Promise<void> };

export type CopyOptions = {
  clipboard?: ClipboardLike | null;
  within?: Node;
  execCommand?: (command: string) => boolean;
};

const runCommand = (command: string): boolean => document.execCommand(command);

function copyBySelection(
  text: string,
  within: Node | undefined,
  execCommand: CopyOptions["execCommand"] & {},
): boolean {
  const root = within?.getRootNode();
  const shadow = root instanceof ShadowRoot ? root : null;
  const previous = (shadow ?? document).activeElement as HTMLElement | null;
  const selection = document.getSelection();
  const ranges = Array.from({ length: selection?.rangeCount ?? 0 }, (_, index) =>
    selection!.getRangeAt(index),
  );
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.tabIndex = -1;
  field.setAttribute("aria-hidden", "true");
  field.style.cssText =
    "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none";
  (shadow ?? document.body).append(field);
  field.focus({ preventScroll: true });
  field.select();
  let copied = false;
  try {
    copied = execCommand("copy");
  } catch {
    copied = false;
  }
  field.remove();
  previous?.focus({ preventScroll: true });
  selection?.removeAllRanges();
  for (const range of ranges) selection?.addRange(range);
  return copied;
}

export async function copyText(
  text: string,
  { clipboard = navigator.clipboard ?? null, within, execCommand = runCommand }: CopyOptions = {},
): Promise<boolean> {
  if (clipboard) {
    try {
      await clipboard.writeText(text);
      return true;
    } catch {
      return copyBySelection(text, within, execCommand);
    }
  }
  return copyBySelection(text, within, execCommand);
}
