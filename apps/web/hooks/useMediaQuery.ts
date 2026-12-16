import { useCallback, useSyncExternalStore } from "react";

/** Phones get bottom sheets, wider screens get dialogs. */
export const DESKTOP_MEDIA_QUERY = "(min-width: 768px)";

/** Whether a CSS media query matches, kept in sync with the window. `false` during server rendering. */
export const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener("change", onChange);
      return () => mediaQueryList.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
};
