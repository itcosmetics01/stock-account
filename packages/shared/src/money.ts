/**
 * Money helpers.
 *
 * Amounts are stored as integers in minor units: euro cents and taka poisha (৳1 = 100 poisha).
 * Rates are taka per €1. Calculations run on unrounded numbers; round only for display.
 */

/** 6.5 (euros or taka) → 650 (cents or poisha). Inputs are validated to at most 2 decimals. */
export const toMinorUnits = (amount: number): number => Math.round(amount * 100);

/** 650 (cents or poisha) → 6.5 (euros or taka). */
export const toMajorUnits = (minor: number): number => minor / 100;

/** Rounds to `decimals` places, for display and for comparing with worked examples. */
export const roundTo = (value: number, decimals: number): number => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

/** Rounds a computed minor-unit amount (which may be fractional) to a whole cent or poisha. */
export const roundMinor = (minor: number): number => Math.round(minor) || 0;

/** Same as `roundMinor`, but keeps `null` (an unknown amount). */
export const roundMinorOrNull = (minor: number | null): number | null =>
  minor === null ? null : roundMinor(minor);

const TAKA_FORMAT = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const EURO_FORMAT = new Intl.NumberFormat("en-IE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const RATE_FORMAT = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 4 });

/**
 * Taka with Bangladeshi digit grouping, rounded to whole taka: 12_000_000 poisha → "৳1,20,000".
 * Returns `fallback` for an unknown (null) amount.
 */
export const formatBdt = (poisha: number | null | undefined, fallback = "—"): string => {
  if (poisha == null || Number.isNaN(poisha)) return fallback;
  const taka = Math.round(poisha / 100) || 0; // `|| 0` turns -0 into 0
  return taka < 0 ? `-৳${TAKA_FORMAT.format(-taka)}` : `৳${TAKA_FORMAT.format(taka)}`;
};

/** Euros with 2 decimals: 650 cents → "€6.50". Returns `fallback` for an unknown (null) amount. */
export const formatEur = (cents: number | null | undefined, fallback = "—"): string => {
  if (cents == null || Number.isNaN(cents)) return fallback;
  const euros = Math.round(cents) / 100;
  return euros < 0 ? `-€${EURO_FORMAT.format(-euros)}` : `€${EURO_FORMAT.format(euros)}`;
};

/**
 * A taka amount in euro cents at `eurToBdt` taka per €1: 14_200 poisha at 142 → 100 cents (€1).
 * Unrounded, like the costing results; formatEur rounds it.
 */
export const bdtToEurCents = (poisha: number, eurToBdt: number): number => poisha / eurToBdt;

/** A euro amount in taka poisha at `eurToBdt` taka per €1: 650 cents at 142 → 92_300 poisha (৳923). */
export const eurCentsToBdtPoisha = (cents: number, eurToBdt: number): number => cents * eurToBdt;

/** A rate in taka per €1: 142.5 → "৳142.5". */
export const formatRate = (eurToBdt: number): string => `৳${RATE_FORMAT.format(eurToBdt)}`;

/** A ratio as a percentage: 0.14579 → "14.58%". */
export const formatPercent = (ratio: number, decimals = 2): string =>
  `${(ratio * 100).toFixed(decimals)}%`;
