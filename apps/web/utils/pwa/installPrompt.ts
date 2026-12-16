/**
 * The browser's own install prompt (Chrome, Edge, Samsung Internet), kept for the app's "Install
 * app" buttons. Those browsers fire `beforeinstallprompt` once per page load, as soon as the app
 * can be installed, so this module starts listening when it is first imported, before React
 * renders: components/shared/Providers.tsx imports it on every page, the login page included.
 */

/** Not in TypeScript's DOM types: only Chromium browsers have it. */
export interface IBeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type IInstallOutcome = "accepted" | "dismissed" | "unavailable";

let installPrompt: IBeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

const setInstallPrompt = (next: IBeforeInstallPromptEvent | null) => {
  installPrompt = next;
  listeners.forEach((listener) => listener());
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Keep it for the app's button instead of the browser's own banner.
    event.preventDefault();
    setInstallPrompt(event as IBeforeInstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => setInstallPrompt(null));
}

/** For `useSyncExternalStore`. */
export const subscribeToInstallPrompt = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The prompt the browser offered, or `null`: not offered yet, already used, or installed. */
export const getInstallPrompt = (): IBeforeInstallPromptEvent | null => installPrompt;

/** Shows the browser's install dialog. Call it from a click: browsers require one. */
export async function promptToInstall(): Promise<IInstallOutcome> {
  const prompt = installPrompt;
  if (!prompt) return "unavailable";
  // A prompt can be shown only once.
  setInstallPrompt(null);
  await prompt.prompt();
  const { outcome } = await prompt.userChoice;
  return outcome;
}
