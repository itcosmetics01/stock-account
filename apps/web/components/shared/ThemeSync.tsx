"use client";

import { useEffect } from "react";
import {
  applyTheme,
  resolveTheme,
  subscribeToSystemTheme,
  systemIsDark,
  themePreference,
} from "@/utils/theme";

/**
 * Keeps the page light or dark as chosen under More and, for "System", with the phone's setting,
 * in this tab and when another tab changes it. The first paint is THEME_SCRIPT's (app/layout.tsx).
 * It reads the choice itself rather than through React state, which would briefly hold the
 * server's guess ("system") while the page starts and could flash the wrong theme.
 */
export default function ThemeSync() {
  useEffect(() => {
    const update = () => applyTheme(resolveTheme(themePreference.read(), systemIsDark()));
    update();
    const stopFollowingChoice = themePreference.subscribe(update);
    const stopFollowingPhone = subscribeToSystemTheme(update);
    return () => {
      stopFollowingChoice();
      stopFollowingPhone();
    };
  }, []);

  return null;
}
