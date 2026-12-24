import { useState } from "preact/hooks";

export function useControlled<T>(
  value: T | undefined,
  defaultValue: T,
  onChange?: (next: T) => void,
): [T, (next: T) => void] {
  const [inner, setInner] = useState(defaultValue);
  const current = value === undefined ? inner : value;
  return [
    current,
    (next) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    },
  ];
}
