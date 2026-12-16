import { describe, expect, it } from "vitest";
import { createCodeCooldown } from "./createCodeCooldown";

describe("createCodeCooldown", () => {
  it("counts a code at most once per cooldown", () => {
    const isCountable = createCodeCooldown(1_500);
    expect(isCountable("123", 0)).toBe(true);
    expect(isCountable("123", 500)).toBe(false);
    expect(isCountable("123", 1_499)).toBe(false);
    expect(isCountable("123", 1_500)).toBe(true);
  });

  it("keeps a separate cooldown for each code", () => {
    const isCountable = createCodeCooldown(1_500);
    expect(isCountable("123", 0)).toBe(true);
    expect(isCountable("456", 100)).toBe(true);
    expect(isCountable("123", 200)).toBe(false);
  });
});
