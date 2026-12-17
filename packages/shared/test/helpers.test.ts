import { describe, expect, it } from "vitest";
import {
  formatShortDate,
  isInPeriod,
  isoDateToDate,
  dateToIsoDate,
  resolvePeriodPreset,
  todayIsoDate,
} from "../src/dates.js";
import {
  bdtToEurCents,
  eurCentsToBdtPoisha,
  formatBdt,
  formatEur,
  formatPercent,
  formatRate,
  toMinorUnits,
} from "../src/money.js";
import { createPurchaseSchema, createSaleSchema, emailSchema } from "../src/schemas/index.js";

describe("money", () => {
  it("formats taka with Bangladeshi grouping, rounded to whole taka", () => {
    expect(formatBdt(12_000_000)).toBe("৳1,20,000");
    expect(formatBdt(120_133.33)).toBe("৳1,201");
    expect(formatBdt(-50_000)).toBe("-৳500");
    expect(formatBdt(-20)).toBe("৳0");
    expect(formatBdt(null)).toBe("—");
  });

  it("formats euros with 2 decimals", () => {
    expect(formatEur(650)).toBe("€6.50");
    expect(formatEur(123_456)).toBe("€1,234.56");
    expect(formatEur(null, "?")).toBe("?");
  });

  it("converts taka to euros at a rate", () => {
    expect(bdtToEurCents(14_200, 142)).toBe(100);
    // ৳5,000 at ৳142 per €1 is €35.2112…
    expect(formatEur(bdtToEurCents(500_000, 142))).toBe("€35.21");
    expect(formatEur(bdtToEurCents(-500_000, 142))).toBe("-€35.21");
  });

  it("converts euros to taka at a rate", () => {
    expect(eurCentsToBdtPoisha(100, 142)).toBe(14_200);
    // €6.50 at ৳142.5 per €1 is ৳926.25
    expect(formatBdt(eurCentsToBdtPoisha(650, 142.5))).toBe("৳926");
    expect(formatBdt(eurCentsToBdtPoisha(-650, 142))).toBe("-৳923");
  });

  it("formats rates and percentages", () => {
    expect(formatRate(142.5)).toBe("৳142.5");
    expect(formatPercent(85 / 583)).toBe("14.58%");
  });

  it("converts major to minor units without float drift", () => {
    expect(toMinorUnits(6.5)).toBe(650);
    expect(toMinorUnits(19.99)).toBe(1999);
    expect(toMinorUnits(0.29)).toBe(29);
  });
});

describe("dates", () => {
  it("takes today in the Europe/Rome time zone", () => {
    // 23:30 UTC on 31 Dec is already 1 Jan in Rome.
    expect(todayIsoDate(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });

  it("formats short dates", () => {
    expect(formatShortDate("2026-12-14")).toBe("14 Dec");
    expect(formatShortDate("2026-01-05", { withYear: true })).toBe("5 Jan 2026");
  });

  it("round-trips @db.Date values", () => {
    expect(dateToIsoDate(isoDateToDate("2026-02-28"))).toBe("2026-02-28");
  });

  it("resolves period presets", () => {
    expect(resolvePeriodPreset("this_month", "2026-02-10")).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
    expect(resolvePeriodPreset("last_month", "2026-01-10")).toEqual({
      from: "2025-12-01",
      to: "2025-12-31",
    });
    expect(resolvePeriodPreset("this_year", "2026-06-01")).toEqual({
      from: "2026-01-01",
      to: "2026-12-31",
    });
    expect(resolvePeriodPreset("all_time")).toEqual({ from: null, to: null });
  });

  it("checks inclusive periods", () => {
    const december = { from: "2026-12-01", to: "2026-12-31" };
    expect(isInPeriod("2026-12-01", december)).toBe(true);
    expect(isInPeriod("2026-12-31", december)).toBe(true);
    expect(isInPeriod("2027-01-01", december)).toBe(false);
    expect(isInPeriod("1999-01-01", { from: null, to: null })).toBe(true);
  });
});

describe("schemas", () => {
  const productId = "0193c4f0-0000-7000-8000-000000000001";

  it("normalises emails", () => {
    expect(emailSchema.parse("  Me@Example.COM ")).toBe("me@example.com");
  });

  it("requires exactly one of productId and newProduct", () => {
    expect(createPurchaseSchema.safeParse({ quantity: 1 }).success).toBe(false);
    expect(
      createPurchaseSchema.safeParse({ productId, newProduct: { name: "X" }, quantity: 1 }).success,
    ).toBe(false);
    expect(createPurchaseSchema.safeParse({ productId, quantity: 1 }).success).toBe(true);
  });

  it("rejects unknown keys and more than 2 decimals", () => {
    expect(createPurchaseSchema.safeParse({ productId, quantity: 1, extra: true }).success).toBe(
      false,
    );
    expect(
      createPurchaseSchema.safeParse({ productId, quantity: 1, unitPriceEur: 1.234 }).success,
    ).toBe(false);
  });

  it("applies sale defaults and turns empty text into null", () => {
    const sale = createSaleSchema.parse({
      productId,
      quantity: 2,
      unitPriceBdt: 1500,
      customerName: "  ",
    });
    expect(sale.paymentStatus).toBe("PENDING");
    expect(sale.deliveryStatus).toBe("PENDING");
    expect(sale.customerName).toBeNull();
  });
});
