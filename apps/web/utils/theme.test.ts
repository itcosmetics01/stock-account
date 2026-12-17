import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { resolveTheme, THEME_SCRIPT } from "./theme";

describe("resolveTheme", () => {
  it("follows the device for Auto, and the choice otherwise", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
  });
});

/**
 * Runs THEME_SCRIPT, the script in <head>, as a browser would before the first paint: with a
 * stored choice (or none) on a light or dark device. Returns the <html> element it touched.
 */
function runThemeScript(
  stored: string | null,
  deviceIsDark: boolean,
  { storageFails = false } = {},
) {
  const html = { classList: { toggle: vi.fn() }, style: { colorScheme: "" } };
  runInNewContext(THEME_SCRIPT, {
    localStorage: {
      getItem: () => {
        if (storageFails) throw new Error("Storage is unavailable");
        return stored;
      },
    },
    matchMedia: (query: string) => ({
      matches: query === "(prefers-color-scheme: dark)" && deviceIsDark,
    }),
    document: { documentElement: html },
  });
  return html;
}

describe("THEME_SCRIPT", () => {
  it("draws the page dark when Dark was chosen, even on a light device", () => {
    const html = runThemeScript("dark", false);
    expect(html.classList.toggle).toHaveBeenCalledWith("dark", true);
    expect(html.style.colorScheme).toBe("dark");
  });

  it("stays light when Light was chosen, even on a dark device", () => {
    const html = runThemeScript("light", true);
    expect(html.classList.toggle).toHaveBeenCalledWith("dark", false);
    expect(html.style.colorScheme).toBe("light");
  });

  it("follows the device with Auto or no choice yet", () => {
    expect(runThemeScript(null, true).style.colorScheme).toBe("dark");
    expect(runThemeScript("system", false).style.colorScheme).toBe("light");
  });

  it("leaves the page as it is when storage is unavailable", () => {
    const html = runThemeScript(null, true, { storageFails: true });
    expect(html.classList.toggle).not.toHaveBeenCalled();
  });
});
