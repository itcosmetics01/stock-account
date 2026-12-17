import { useSyncExternalStore } from "react";
import type { ITheme, IThemePreference } from "@/lib/types";
import { resolveTheme, subscribeToSystemTheme, systemIsDark, themePreference } from "@/utils/theme";

interface IUseTheme {
  /** The choice under More. */
  preference: IThemePreference;
  /** What the page is drawn in now. */
  theme: ITheme;
  setPreference: (preference: IThemePreference) => void;
}

/** The theme chosen on this device, and the one it comes to with the phone's setting. */
export function useTheme(): IUseTheme {
  const preference = useSyncExternalStore(
    themePreference.subscribe,
    themePreference.read,
    (): IThemePreference => "system",
  );
  const isSystemDark = useSyncExternalStore(subscribeToSystemTheme, systemIsDark, () => false);

  return {
    preference,
    theme: resolveTheme(preference, isSystemDark),
    setPreference: themePreference.write,
  };
}
