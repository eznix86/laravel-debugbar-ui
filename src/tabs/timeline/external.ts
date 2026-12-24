import { useLayoutEffect, useReducer, useRef } from "preact/hooks";

export type External<T> = {
  get(): T;
  set(next: T): void;
  subscribe(listener: () => void): () => void;
};

export function createExternal<T>(initial: T): External<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next) {
      if (Object.is(next, value)) return;
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export function useExternal<T, S>(source: External<T>, select: (value: T) => S): S {
  const [, update] = useReducer((count: number) => count + 1, 0);
  const choose = useRef(select);
  choose.current = select;
  const selected = select(source.get());
  const last = useRef(selected);
  last.current = selected;

  useLayoutEffect(() => {
    const check = () => {
      if (!Object.is(last.current, choose.current(source.get()))) update(0);
    };
    check();
    return source.subscribe(check);
  }, [source]);

  return selected;
}
