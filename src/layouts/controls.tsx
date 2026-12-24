import type { IconName } from "~/ui/icons.ts";
import { Button } from "~/ui/button.tsx";
import type { Dock } from "~/store/settings.ts";
import { useBar, useStore } from "~/use-store.ts";

type Props = { open: boolean; settings: boolean; dock: Dock; fullscreen: boolean };

export function MinimizeButton() {
  const { store } = useBar();
  return (
    <Button
      icon="minimize"
      aria-label="Minimize debugbar"
      title="Minimize"
      onClick={() => store.setView("minimized")}
    />
  );
}

export function AnnotateButton() {
  const { features, annotations } = useBar();
  const picking = useStore((state) => state.picking);
  if (!features.active("annotations")) return null;
  return (
    <Button
      icon="annotate"
      pressed={picking}
      aria-label="Annotate"
      title="Annotate an element on the page"
      onClick={annotations.togglePicking}
    />
  );
}

function collapseIcon(dock: Dock, open: boolean): IconName {
  if (dock !== "bottom") return dock;
  return open ? "down" : "up";
}

export function Controls({ open, settings, dock, fullscreen }: Props) {
  const { store } = useBar();
  const fullLabel = fullscreen ? "Exit full screen" : "Full screen";
  return (
    <>
      <AnnotateButton />
      <Button
        icon="settings"
        pressed={open && settings}
        aria-label="Settings"
        title="Settings"
        onClick={() => store.toggleSettings()}
      />
      <Button
        icon={fullscreen && open ? "shrink" : "expand"}
        pressed={open && fullscreen}
        aria-label={fullLabel}
        title={fullLabel}
        onClick={() => store.toggleFullscreen()}
      />
      <MinimizeButton />
      <Button
        icon={collapseIcon(dock, open)}
        aria-label={`${open ? "Collapse" : "Expand"} debugbar`}
        onClick={() => store.setView(open ? "collapsed" : "open")}
      />
    </>
  );
}
