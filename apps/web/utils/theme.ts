/*
 * Light or dark. The page is drawn dark when <html> has the `dark` class (app/globals.css).
 * THEME_SCRIPT sets it before the first paint, and ThemeSync keeps it in step afterwards with
 * the choice under More and, for "system", with the phone's setting.
 */
import { THEME_COLOR_DARK, THEME_COLOR_LIGHT } from "@/lib/appMetadata";
import type { ITheme, IThemePreference } from "@/lib/types";
import { createDevicePreference } from "@/utils/devicePreference";

/** Also read by public/offline.html, which can't import this file: keep them in step. */
const THEME_STORAGE_KEY = "stock-sales:theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

export const THEME_PREFERENCES = [
  "system",
  "light",
  "dark",
] as const satisfies readonly IThemePreference[];

/** The theme chosen on this device. */
export const themePreference = createDevicePreference<IThemePreference>({
  key: THEME_STORAGE_KEY,
  values: THEME_PREFERENCES,
  fallback: "system",
});

export const resolveTheme = (preference: IThemePreference, systemIsDark: boolean): ITheme =>
  preference === "system" ? (systemIsDark ? "dark" : "light") : preference;

export const systemIsDark = (): boolean => window.matchMedia(DARK_QUERY).matches;

export function subscribeToSystemTheme(listener: () => void): () => void {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/**
 * Turns off CSS transitions until the next tick. Switching theme otherwise fades the parts that
 * have colour transitions (chips, buttons) while the rest changes at once, so for a moment a
 * chosen chip looks unchosen and some labels can't be read.
 */
function pauseTransitions(): () => void {
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.append(style);
  return () => {
    // Apply the new colours while transitions are off, then allow them again.
    void window.getComputedStyle(document.body).color;
    setTimeout(() => style.remove(), 1);
  };
}

/**
 * Draws the page in `theme`: the class picks the app's colours, `color-scheme` the browser's own
 * (scrollbars, date pickers), and theme-color its toolbar.
 */
export function applyTheme(theme: ITheme): void {
  const root = document.documentElement;
  const isSwitching = root.classList.contains("dark") !== (theme === "dark");
  const resumeTransitions = isSwitching ? pauseTransitions() : null;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  resumeTransitions?.();
  const toolbarColor = theme === "dark" ? THEME_COLOR_DARK : THEME_COLOR_LIGHT;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", toolbarColor);
  }
}

/**
 * Runs in <head> before the page paints (app/layout.tsx), so a dark page never flashes white.
 * It's plain old JavaScript in a string because it runs before any of the app's code loads.
 */
export const THEME_SCRIPT = `(function () {
  try {
    var preference = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    var dark =
      preference === "dark" ||
      (preference !== "light" && matchMedia(${JSON.stringify(DARK_QUERY)}).matches);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  } catch (error) {}
})();`;
