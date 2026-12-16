import { useSyncExternalStore } from "react";
import { useSheet } from "@/hooks/useSheet";
import { canAddToHomeScreenHere } from "@/utils/pwa/canAddToHomeScreen";
import {
  getInstallPrompt,
  promptToInstall,
  subscribeToInstallPrompt,
  type IInstallOutcome,
} from "@/utils/pwa/installPrompt";

/**
 * How this browser installs the app: with its own dialog ("prompt": Chrome, Edge, Samsung
 * Internet), with Share → Add to Home Screen ("homeScreen": Safari on iPhone and iPad), or not at
 * all (`null`: already installed, or a browser that can't).
 */
export type IInstallMethod = "prompt" | "homeScreen" | null;

/** The browser dialog's answer, or "showedSteps" after opening the Add to Home Screen steps. */
export type IInstallResult = IInstallOutcome | "showedSteps";

const subscribeToNothing = () => () => {};

/**
 * "Install app" for any browser. `method` is `null` while the page renders on the server and
 * hydrates, so install buttons appear just after.
 *
 *   const { method, install } = useInstallApp();
 *   if (method) return <Button onClick={() => void install()}>Install app</Button>;
 */
export function useInstallApp(): {
  method: IInstallMethod;
  install: () => Promise<IInstallResult>;
} {
  const installPrompt = useSyncExternalStore(
    subscribeToInstallPrompt,
    getInstallPrompt,
    () => null,
  );
  // Doesn't change while the page is open.
  const canAddToHomeScreen = useSyncExternalStore(
    subscribeToNothing,
    canAddToHomeScreenHere,
    () => false,
  );
  const { openSheet } = useSheet();
  const method: IInstallMethod = installPrompt
    ? "prompt"
    : canAddToHomeScreen
      ? "homeScreen"
      : null;

  const install = async (): Promise<IInstallResult> => {
    if (method === "homeScreen") {
      openSheet({ kind: "addToHomeScreen" });
      return "showedSteps";
    }
    return promptToInstall();
  };

  return { method, install };
}
