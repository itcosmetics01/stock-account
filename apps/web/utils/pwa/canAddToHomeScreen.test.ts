import { describe, expect, it } from "vitest";
import { canAddToHomeScreen } from "./canAddToHomeScreen";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/138.0.7204.119 Mobile/15E148 Safari/604.1";
const IPHONE_FIREFOX =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/141.0 Mobile/15E148 Safari/605.1.15";
const IPHONE_INSTAGRAM =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 390.0.0.28.85";
/** iPad Safari asks for desktop sites by default, so it says "Macintosh". */
const IPAD_SAFARI =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36";

describe("canAddToHomeScreen", () => {
  it("is true in Safari on an iPhone", () => {
    expect(
      canAddToHomeScreen({ userAgent: IPHONE_SAFARI, maxTouchPoints: 5, isStandalone: false }),
    ).toBe(true);
  });

  it("is true in Safari on an iPad, which says it's a Mac but has a touch screen", () => {
    expect(
      canAddToHomeScreen({ userAgent: IPAD_SAFARI, maxTouchPoints: 5, isStandalone: false }),
    ).toBe(true);
  });

  it("is false on a Mac", () => {
    expect(
      canAddToHomeScreen({ userAgent: IPAD_SAFARI, maxTouchPoints: 0, isStandalone: false }),
    ).toBe(false);
  });

  it("is false once the app is opened from the Home Screen", () => {
    expect(
      canAddToHomeScreen({ userAgent: IPHONE_SAFARI, maxTouchPoints: 5, isStandalone: true }),
    ).toBe(false);
  });

  it.each([
    ["Chrome on iPhone", IPHONE_CHROME],
    ["Firefox on iPhone", IPHONE_FIREFOX],
    ["Instagram's built-in browser", IPHONE_INSTAGRAM],
    ["Chrome on Android", ANDROID_CHROME],
  ])("is false in %s", (_name, userAgent) => {
    expect(canAddToHomeScreen({ userAgent, maxTouchPoints: 5, isStandalone: false })).toBe(false);
  });
});
