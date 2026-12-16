/**
 * Turning what people type into money fields into numbers, and back.
 *
 * People type "6,50" (Italian decimal comma) as well as "6.50", and "1,20,000" or "1,500"
 * (digit grouping). A comma followed by one or two final digits is a decimal comma; any other
 * comma is grouping.
 */

/** `null` for an empty field, `NaN` for text that isn't a number (the form shows an error). */
export const parseAmountText = (text: string): number | null => {
  const trimmed = text.trim().replace(/\s+/g, "");
  if (trimmed === "") return null;
  const normalized = /^\d+,\d{1,2}$/.test(trimmed)
    ? trimmed.replace(",", ".")
    : trimmed.replaceAll(",", "");
  if (!/^(\d+\.?\d*|\.\d+)$/.test(normalized)) return Number.NaN;
  return Number(normalized);
};

/** The text to show for a value set by the form (a prefilled price, a reset): 1500 → "1500". */
export const formatAmountText = (value: number | null | undefined): string =>
  value == null || Number.isNaN(value) ? "" : String(value);

/** Whether two field values mean the same thing (`NaN` equals `NaN`, `null` equals `undefined`). */
export const isSameAmount = (
  a: number | null | undefined,
  b: number | null | undefined,
): boolean => {
  if (a == null || b == null) return a == null && b == null;
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.isNaN(a) && Number.isNaN(b);
  return a === b;
};
