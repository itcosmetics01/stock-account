import { describe, expect, it } from "vitest";
import { createReadConfirmer } from "./createReadConfirmer";

describe("createReadConfirmer", () => {
  it("accepts a code only when it's read twice in a row", () => {
    const isReadTwice = createReadConfirmer();
    expect(isReadTwice("4006381333931", 0)).toBe(false);
    expect(isReadTwice("4006381333931", 125)).toBe(true);
  });

  it("starts over when a different code is read in between", () => {
    const isReadTwice = createReadConfirmer();
    expect(isReadTwice("4006381333931", 0)).toBe(false);
    expect(isReadTwice("4006381333937", 125)).toBe(false); // a misread
    expect(isReadTwice("4006381333931", 250)).toBe(false);
    expect(isReadTwice("4006381333931", 375)).toBe(true);
  });

  it("doesn't pair reads that are too far apart", () => {
    const isReadTwice = createReadConfirmer(1_000);
    expect(isReadTwice("123", 0)).toBe(false);
    expect(isReadTwice("123", 1_001)).toBe(false);
    expect(isReadTwice("123", 1_500)).toBe(true);
  });

  it("needs two fresh reads after each confirmation", () => {
    const isReadTwice = createReadConfirmer();
    isReadTwice("123", 0);
    expect(isReadTwice("123", 125)).toBe(true);
    expect(isReadTwice("123", 250)).toBe(false);
    expect(isReadTwice("123", 375)).toBe(true);
  });
});
