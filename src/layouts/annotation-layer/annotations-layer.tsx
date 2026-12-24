import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { isPending, pendingCount } from "~/annotations/order.ts";
import { selectorOf } from "~/annotations/selector.ts";
import { modeOf } from "~/layouts/root-attributes.ts";
import {
  measureLayer,
  nothingPlaced,
  samePlaced,
  type Placed,
} from "~/layouts/annotation-layer/measure-layer.ts";
import { Outline } from "~/layouts/annotation-layer/outline.tsx";
import { Pins } from "~/layouts/annotation-layer/pins.tsx";
import { Popup } from "~/layouts/annotation-layer/popup.tsx";
import {
  useEscape,
  usePlacementEvents,
  useRefreshEvents,
} from "~/layouts/annotation-layer/use-layer-events.ts";
import { usePicking } from "~/layouts/annotation-layer/use-picking.ts";
import { useBar, useStore } from "~/use-store.ts";

type Hover = { element: Element; label: string };

export function AnnotationsLayer({ root }: { root: HTMLElement }) {
  const { annotations, store } = useBar();
  useStore((state) => state.revision);
  const { state } = store;
  const mode = useStore((current) => modeOf(current.theme));
  const [placed, setPlaced] = useState<Placed>(nothingPlaced);
  const [hover, setHover] = useState<Hover | null>(null);
  const label = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);

  const { pathname } = annotations.page();
  const pending = pendingCount(state.annotations) > 0;
  const hereNow = state.annotations.some((item) => isPending(item) && item.path === pathname);
  const picking = state.picking;

  const measure = (previous: Placed): Placed =>
    measureLayer({
      state,
      root,
      hover: picking ? (hover?.element ?? null) : null,
      label: label.current,
      popup: popup.current,
      pathname,
      resolve: annotations.resolve,
      previous,
    });

  const place = () => setPlaced((previous) => measure(previous));
  const placeNow = useRef(place);
  placeNow.current = place;

  useLayoutEffect(() => {
    const next = measure(placed);
    if (!samePlaced(placed, next)) setPlaced(next);
  });

  usePicking({
    active: picking,
    host: annotations.host,
    onHover: (element) =>
      setHover((current) =>
        element === null
          ? null
          : current?.element === element
            ? current
            : { element, label: `${element.localName} ${selectorOf(element)}` },
      ),
    onPick: annotations.pick,
  });
  useEscape(picking || state.popup !== null, () =>
    picking ? annotations.setPicking(false) : annotations.closePopup(),
  );
  useRefreshEvents(annotations, pending);
  usePlacementEvents(picking || state.popup !== null || hereNow, () => placeNow.current());

  const labelText = picking && hover ? hover.label : null;

  return (
    <div id="dbb-annotations" data-mode={mode}>
      <Outline outline={placed.outline} label={placed.label} text={labelText} labelRef={label} />
      <Pins pins={placed.pins} />
      {state.popup && (
        <Popup
          key={state.popup.serial}
          popup={state.popup}
          position={placed.popup}
          popupRef={popup}
          onLayout={() => placeNow.current()}
        />
      )}
    </div>
  );
}
