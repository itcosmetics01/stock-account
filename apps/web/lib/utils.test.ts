import { describe, expect, it } from "vitest";
import { formatSignedCount, pluralize, toOptions } from "./utils";

describe("pluralize", () => {
  it("picks singular or plural and groups digits the Bangladeshi way", () => {
    expect(pluralize(1, "sale")).toBe("1 sale");
    expect(pluralize(0, "sale")).toBe("0 sales");
    expect(pluralize(120_000, "item")).toBe("1,20,000 items");
    expect(pluralize(2, "item has", "items have")).toBe("2 items have");
  });
});

describe("formatSignedCount", () => {
  it("shows the sign of a stock change with a real minus sign", () => {
    expect(formatSignedCount(12)).toBe("+12");
    expect(formatSignedCount(-4)).toBe("−4");
    expect(formatSignedCount(0)).toBe("0");
  });
});

describe("toOptions", () => {
  it("keeps the order of the values", () => {
    expect(toOptions(["PAID", "PENDING"] as const, { PAID: "Paid", PENDING: "Pending" })).toEqual([
      { value: "PAID", label: "Paid" },
      { value: "PENDING", label: "Pending" },
    ]);
  });
});
