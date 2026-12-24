import { createContext } from "preact";
import { useContext, useLayoutEffect, useReducer, useRef } from "preact/hooks";
import type { Api } from "~/api.ts";
import type { Annotations } from "~/annotations/create-annotations.ts";
import type { Boot } from "~/boot.ts";
import type { Features } from "~/features.ts";
import type { Language } from "~/languages/language.ts";
import type { Store } from "~/store/create-store.ts";
import type { State } from "~/store/state.ts";
import type { RequestHistory } from "~/history.ts";
import type { Track } from "~/tracking.ts";

export type Bar = {
  store: Store;
  boot: Boot;
  language: Language;
  features: Features;
  api: Api;
  track: Track;
  history: RequestHistory;
  annotations: Annotations;
};

export const BarContext = createContext<Bar | null>(null);

export function useBar(): Bar {
  const bar = useContext(BarContext);
  if (!bar) throw new Error("useBar needs a BarContext.Provider");
  return bar;
}

export function useStore<T>(
  select: (state: State) => T,
  same: (a: T, b: T) => boolean = Object.is,
): T {
  const { store } = useBar();
  const [, update] = useReducer((count: number) => count + 1, 0);
  const selected = select(store.state);
  const last = useRef(selected);
  last.current = selected;
  const choose = useRef(select);
  choose.current = select;

  useLayoutEffect(() => {
    const check = () => {
      if (!same(last.current, choose.current(store.state))) update(0);
    };
    check();
    return store.subscribe(check);
  }, [store]);

  return selected;
}
