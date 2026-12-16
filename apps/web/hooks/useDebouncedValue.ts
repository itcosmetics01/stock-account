import { useEffect, useState } from "react";

/** `value`, updated only after it stops changing for `delayMs`. For search boxes that hit the API. */
export const useDebouncedValue = <TValue>(value: TValue, delayMs = 300): TValue => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
};
