import { describe, expect, it } from "vitest";
import { formatMoneyText, moneyTextFromEuros, moneyTextFromTaka } from "./moneyText";

describe("moneyTextFromTaka", () => {
  it("shows taka first, then euros at the rate", () => {
    // ৳1,500 at ৳142 per €1 is €10.5633…
    expect(moneyTextFromTaka(150_000, "BDT", 142)).toEqual({ main: "৳1,500", other: "€10.56" });
  });

  it("shows euros first when that's the choice", () => {
    expect(moneyTextFromTaka(150_000, "EUR", 142)).toEqual({ main: "€10.56", other: "৳1,500" });
  });

  it("converts Example A's landed cost of ৳1,201.33 to €8.46", () => {
    expect(moneyTextFromTaka(120_133, "EUR", 142)).toEqual({ main: "€8.46", other: "৳1,201" });
  });

  it("keeps the minus sign of a loss in both currencies", () => {
    expect(moneyTextFromTaka(-14_200, "BDT", 142)).toEqual({ main: "-৳142", other: "-€1.00" });
  });

  it("shows taka only while there's no rate", () => {
    expect(moneyTextFromTaka(150_000, "EUR", undefined)).toEqual({ main: "৳1,500", other: null });
    expect(moneyTextFromTaka(150_000, "EUR", 0)).toEqual({ main: "৳1,500", other: null });
  });

  it("shows the fallback for an unknown amount", () => {
    expect(moneyTextFromTaka(null, "BDT", 142)).toEqual({ main: "—", other: null });
    expect(moneyTextFromTaka(undefined, "EUR", 142, "No cost")).toEqual({
      main: "No cost",
      other: null,
    });
  });
});

describe("moneyTextFromEuros", () => {
  it("shows euros first, then the taka at the record's own rate", () => {
    expect(moneyTextFromEuros(650, 142)).toEqual({ main: "€6.50", other: "৳923" });
    expect(moneyTextFromEuros(7_800, 150)).toEqual({ main: "€78.00", other: "৳11,700" });
  });

  it("shows the fallback for an unknown amount", () => {
    expect(moneyTextFromEuros(null, 142, "No price")).toEqual({ main: "No price", other: null });
  });
});

describe("formatMoneyText", () => {
  it("puts the other currency in brackets", () => {
    expect(formatMoneyText({ main: "৳1,500", other: "€10.56" })).toBe("৳1,500 (€10.56)");
  });

  it("shows the main amount alone when there's no other", () => {
    expect(formatMoneyText({ main: "৳1,500", other: null })).toBe("৳1,500");
  });
});
