import type { PlacedPin } from "~/layouts/annotation-layer/measure-layer.ts";
import { useBar } from "~/use-store.ts";

export function Pins({ pins }: { pins: PlacedPin[] }) {
  const { annotations, store } = useBar();

  function open(id: number) {
    const item = store.state.annotations.find((entry) => entry.id === id);
    const target = item && annotations.resolve(item);
    if (item && target)
      annotations.openPopup({ annotation: item, target, selector: item.selector });
  }

  return (
    <div class="dbb-pins">
      {pins.map((pin) => (
        <button
          key={pin.id}
          type="button"
          class="dbb-pin"
          aria-label={`Annotation ${pin.number}`}
          title={pin.note}
          hidden={pin.hidden}
          style={`left:${pin.left}px;top:${pin.top}px`}
          onClick={() => open(pin.id)}
        >
          {pin.number}
        </button>
      ))}
    </div>
  );
}
