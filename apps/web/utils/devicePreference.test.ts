import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDevicePreference } from "./devicePreference";

/** localStorage, or one that refuses every call (some private modes). */
class FakeStorage {
  items = new Map<string, string>();
  broken = false;

  getItem(key: string): string | null {
    if (this.broken) throw new Error("Storage is unavailable");
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.broken) throw new Error("Storage is unavailable");
    this.items.set(key, value);
  }
}

const createSizePreference = () =>
  createDevicePreference({ key: "test:size", values: ["small", "large"], fallback: "small" });

/** The browser's storage event, which another tab's change fires here. */
const storageEvent = (key: string | null) => Object.assign(new Event("storage"), { key });

describe("createDevicePreference", () => {
  let storage: FakeStorage;
  let browserWindow: EventTarget & { localStorage: FakeStorage };

  beforeEach(() => {
    storage = new FakeStorage();
    browserWindow = Object.assign(new EventTarget(), { localStorage: storage });
    vi.stubGlobal("window", browserWindow);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads the fallback until an allowed value is stored", () => {
    const size = createSizePreference();
    expect(size.read()).toBe("small");

    storage.items.set("test:size", "huge");
    expect(size.read()).toBe("small");

    storage.items.set("test:size", "large");
    expect(size.read()).toBe("large");
  });

  it("stores a choice and tells this tab's subscribers", () => {
    const size = createSizePreference();
    const listener = vi.fn();
    const unsubscribe = size.subscribe(listener);

    size.write("large");
    expect(storage.items.get("test:size")).toBe("large");
    expect(size.read()).toBe("large");
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    size.write("small");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("hears a change made in another tab, and only to its own key", () => {
    const size = createSizePreference();
    const listener = vi.fn();
    size.subscribe(listener);

    browserWindow.dispatchEvent(storageEvent("test:other"));
    expect(listener).not.toHaveBeenCalled();

    browserWindow.dispatchEvent(storageEvent("test:size"));
    browserWindow.dispatchEvent(storageEvent(null)); // another tab cleared all storage
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("keeps a choice until the page reloads when storage is unavailable", () => {
    storage.broken = true;
    const size = createSizePreference();
    expect(size.read()).toBe("small");

    size.write("large");
    expect(size.read()).toBe("large");
  });
});
