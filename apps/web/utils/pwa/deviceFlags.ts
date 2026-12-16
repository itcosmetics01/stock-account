/**
 * Yes/no notes kept on this device (localStorage), so a hint shows only once. Where storage is
 * unavailable (some private modes), a note is simply forgotten.
 */
export const DEVICE_FLAGS = {
  /** The iPhone "Add to Home Screen" sheet has opened by itself once. */
  installHelpShown: "stock-sales:install-help-shown",
  /** "Not now" on the Home screen's "Install the app" card. */
  installCardDismissed: "stock-sales:install-card-dismissed",
} as const;

export type IDeviceFlag = keyof typeof DEVICE_FLAGS;

export function hasDeviceFlag(flag: IDeviceFlag): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DEVICE_FLAGS[flag]) === "1";
  } catch {
    return false;
  }
}

export function setDeviceFlag(flag: IDeviceFlag): void {
  try {
    window.localStorage.setItem(DEVICE_FLAGS[flag], "1");
  } catch {
    // Not remembered: the hint may show again.
  }
}
