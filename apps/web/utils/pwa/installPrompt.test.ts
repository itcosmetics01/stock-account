import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as installPromptModule from "./installPrompt";

/** A stand-in for Chrome's event: `prompt()` opens the dialog, `userChoice` is the answer. */
const fakeInstallPrompt = (outcome: "accepted" | "dismissed") =>
  Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn(() => Promise.resolve()),
    userChoice: Promise.resolve({ outcome, platform: "web" }),
  });

describe("installPrompt", () => {
  let browserWindow: EventTarget;
  let installPrompt: typeof installPromptModule;

  beforeEach(async () => {
    // The module listens on `window` as soon as it's imported, so give each test a fresh one.
    browserWindow = new EventTarget();
    vi.stubGlobal("window", browserWindow);
    vi.resetModules();
    installPrompt = await import("./installPrompt");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps the browser's prompt instead of letting it show its own banner", () => {
    const event = fakeInstallPrompt("accepted");
    browserWindow.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(installPrompt.getInstallPrompt()).toBe(event);
  });

  it("tells subscribers when the prompt arrives and when the app is installed", () => {
    const listener = vi.fn();
    const unsubscribe = installPrompt.subscribeToInstallPrompt(listener);

    browserWindow.dispatchEvent(fakeInstallPrompt("accepted"));
    browserWindow.dispatchEvent(new Event("appinstalled"));

    expect(listener).toHaveBeenCalledTimes(2);
    expect(installPrompt.getInstallPrompt()).toBeNull();
    unsubscribe();
  });

  it("shows the prompt once and returns the answer", async () => {
    const event = fakeInstallPrompt("dismissed");
    browserWindow.dispatchEvent(event);

    await expect(installPrompt.promptToInstall()).resolves.toBe("dismissed");
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(installPrompt.getInstallPrompt()).toBeNull();
    await expect(installPrompt.promptToInstall()).resolves.toBe("unavailable");
  });

  it("has nothing to show before the browser offers it", async () => {
    expect(installPrompt.getInstallPrompt()).toBeNull();
    await expect(installPrompt.promptToInstall()).resolves.toBe("unavailable");
  });
});
