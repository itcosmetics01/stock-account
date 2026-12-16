import { describe, expect, it } from "vitest";
import { formatAmountText, isSameAmount, parseAmountText } from "./amountText";

describe("parseAmountText", () => {
  it.each([
    ["6.5", 6.5],
    ["6,5", 6.5],
    ["6,50", 6.5],
    ["1500", 1500],
    ["1,500", 1500],
    ["1,20,000", 120_000],
    ["1,234.56", 1234.56],
    ["1 500", 1500],
    [".5", 0.5],
    ["5.", 5],
    ["  12  ", 12],
  ])("reads %j as %d", (text, expected) => {
    expect(parseAmountText(text)).toBe(expected);
  });

  it("returns null for an empty field", () => {
    expect(parseAmountText("")).toBeNull();
    expect(parseAmountText("   ")).toBeNull();
  });

  it.each(["abc", "-5", "1.2.3", "€5", "5e3", ","])("returns NaN for %j", (text) => {
    expect(parseAmountText(text)).toBeNaN();
  });
});

describe("formatAmountText", () => {
  it("shows numbers as typed, and nothing for an empty value", () => {
    expect(formatAmountText(1500)).toBe("1500");
    expect(formatAmountText(6.5)).toBe("6.5");
    expect(formatAmountText(null)).toBe("");
    expect(formatAmountText(undefined)).toBe("");
    expect(formatAmountText(Number.NaN)).toBe("");
  });
});

describe("isSameAmount", () => {
  it("treats null and undefined as the same empty value", () => {
    expect(isSameAmount(null, undefined)).toBe(true);
    expect(isSameAmount(null, 0)).toBe(false);
  });

  it("treats NaN as equal to NaN only", () => {
    expect(isSameAmount(Number.NaN, Number.NaN)).toBe(true);
    expect(isSameAmount(Number.NaN, 1)).toBe(false);
  });

  it("compares numbers", () => {
    expect(isSameAmount(6.5, 6.5)).toBe(true);
    expect(isSameAmount(6.5, 6.4)).toBe(false);
  });
});
