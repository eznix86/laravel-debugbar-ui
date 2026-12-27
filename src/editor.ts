import type { Language } from "~/languages/language.ts";
import { editors, type EditorName } from "~/store/settings.ts";

export type SourceOptions = {
  chosen: EditorName | null;
  bootEditor: string | undefined;
  root: string | undefined;
  language: Language;
};

export type Source =
  | { kind: "text"; label: string }
  | { kind: "link"; label: string; url: string; copy: string; editor: string }
  | { kind: "path"; label: string; copy: string };

const trimmed = (root: string | undefined) => String(root ?? "").replace(/\/$/, "");

export function editorFor(chosen: EditorName | null, bootEditor: string | undefined): EditorName {
  return (
    chosen ??
    (bootEditor !== undefined && bootEditor in editors ? (bootEditor as EditorName) : "vscode")
  );
}

export function editorUrl(
  editor: EditorName,
  root: string | undefined,
  path: string,
  line: string,
): string | null {
  const file = path.startsWith("/") ? path : `${trimmed(root)}/${path}`;
  const encoded = encodeURI(file);
  switch (editor) {
    case "vscode":
      return `vscode://file${encoded}:${line}`;
    case "cursor":
      return `cursor://file${encoded}:${line}`;
    case "zed":
      return `zed://file${encoded}:${line}`;
    case "phpstorm":
      return `phpstorm://open?file=${encodeURIComponent(file)}&line=${line}`;
    case "sublime":
      return `subl://open?url=${encodeURIComponent(`file://${file}`)}&line=${line}`;
    default:
      return null;
  }
}

export function sourceOf(location: string, options: SourceOptions): Source {
  const match = /^(.+?)(?::(\d+))?(?::\d+)?$/.exec(location);
  if (!match) return { kind: "text", label: location };
  const [, file, found] = match;
  const line = found ?? "1";
  const inApp = file.startsWith("/") || options.language.isAppFile(file);
  const editor = editorFor(options.chosen, options.bootEditor);
  const url =
    inApp && (file.startsWith("/") || options.root)
      ? editorUrl(editor, options.root, file, line)
      : null;
  const full =
    inApp && !file.startsWith("/") && options.root ? `${trimmed(options.root)}/${file}` : file;
  const copy = `${full}:${line}`;
  return url
    ? { kind: "link", label: location, url, copy, editor: editors[editor] }
    : { kind: "path", label: location, copy };
}
