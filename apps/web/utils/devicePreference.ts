/**
 * A choice kept on this device (localStorage), like the theme. Readers hear about a change at
 * once: in this tab through `subscribe`, in other tabs through the browser's storage event.
 * Where storage is unavailable (some private modes), a choice lasts until the page reloads.
 */
export interface IDevicePreference<TValue extends string> {
  read: () => TValue;
  write: (value: TValue) => void;
  subscribe: (listener: () => void) => () => void;
}

interface IDevicePreferenceOptions<TValue extends string> {
  /** The localStorage key, like "stock-sales:theme". */
  key: string;
  /** Every allowed value. Anything else in storage reads as `fallback`. */
  values: readonly TValue[];
  fallback: TValue;
}

export function createDevicePreference<TValue extends string>({
  key,
  values,
  fallback,
}: IDevicePreferenceOptions<TValue>): IDevicePreference<TValue> {
  const listeners = new Set<() => void>();
  // A choice storage refused to keep: it still applies until the page reloads.
  let unsaved: TValue | null = null;

  const isAllowed = (value: string | null): value is TValue =>
    value !== null && (values as readonly string[]).includes(value);

  const read = (): TValue => {
    if (unsaved !== null) return unsaved;
    if (typeof window === "undefined") return fallback;
    try {
      const stored = window.localStorage.getItem(key);
      return isAllowed(stored) ? stored : fallback;
    } catch {
      return fallback;
    }
  };

  const write = (value: TValue): void => {
    try {
      window.localStorage.setItem(key, value);
      unsaved = null;
    } catch {
      unsaved = value;
    }
    for (const listener of listeners) listener();
  };

  const subscribe = (listener: () => void): (() => void) => {
    // `key` is null when another tab clears all storage.
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) listener();
    };
    listeners.add(listener);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  return { read, write, subscribe };
}
