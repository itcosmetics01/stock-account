interface IBrowser {
  userAgent: string;
  maxTouchPoints: number;
  /** Already opened from the Home Screen, so there's nothing to add. */
  isStandalone: boolean;
}

/** Other browsers on iPhone and iPad: they say "Safari" too, but have their own menus. */
const OTHER_IOS_BROWSERS = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|YaBrowser|DuckDuckGo|GSA\//;

/**
 * Whether this is Safari on an iPhone or iPad with the app not yet on the Home Screen. Safari has
 * no install prompt: people add the app with Share → Add to Home Screen, which the app explains.
 * iPads present themselves as Macs, but with a touch screen. Apps' built-in browsers leave out
 * "Safari" and can't add to the Home Screen.
 */
export function canAddToHomeScreen({ userAgent, maxTouchPoints, isStandalone }: IBrowser): boolean {
  const isIos =
    /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return (
    isIos && !isStandalone && /Safari\//.test(userAgent) && !OTHER_IOS_BROWSERS.test(userAgent)
  );
}

let canAddHere: boolean | undefined;

/** `canAddToHomeScreen` for this browser, worked out once per page. Client only. */
export function canAddToHomeScreenHere(): boolean {
  canAddHere ??= canAddToHomeScreen({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    isStandalone:
      window.matchMedia("(display-mode: standalone)").matches ||
      // Older iOS versions report the Home Screen app only here.
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
  });
  return canAddHere;
}
