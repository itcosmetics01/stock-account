import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safeNextPath";

describe("safeNextPath", () => {
  it("keeps paths on this site", () => {
    expect(safeNextPath("/sales?filter=unpaid")).toBe("/sales?filter=unpaid");
    expect(safeNextPath("/stock/123")).toBe("/stock/123");
  });

  it.each([
    null,
    undefined,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "sales",
  ])("falls back to Home for %j", (next) => {
    expect(safeNextPath(next)).toBe("/");
  });

  it("never sends you back to the login page", () => {
    expect(safeNextPath("/login")).toBe("/");
    expect(safeNextPath("/login?next=/sales")).toBe("/");
  });
});
