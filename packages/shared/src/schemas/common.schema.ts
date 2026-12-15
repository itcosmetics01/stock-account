/**
 * Building blocks for the request schemas.
 *
 * Wire format: money is sent in major units with explicit names (`unitPriceEur: 6.5`,
 * `sellPriceBdt: 1500`) and stored by the API in minor units (cents/poisha). Dates are
 * "YYYY-MM-DD" strings. Every object schema is strict: unknown keys are rejected.
 */
import { z } from "zod";

export const idSchema = z.uuid({ error: "Invalid id" });

export const isoDateSchema = z.iso.date({ error: "Use a date like 2026-12-14" });

/** Free text that may be left empty: trims, and turns "" into null so a form can clear it. */
export const optionalTextSchema = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, `Keep it under ${maxLength} characters`)
    .nullish()
    .transform((value) => (value === "" ? null : value));

export const quantitySchema = z
  .int({ error: "Enter a whole number" })
  .min(1, "At least 1")
  .max(100_000, "That's too many");

export const eurAmountSchema = z
  .number({ error: "Enter an amount in euros" })
  .min(0, "Can't be negative")
  .max(1_000_000, "That amount is too large")
  .multipleOf(0.01, "Use at most 2 decimals");

export const bdtAmountSchema = z
  .number({ error: "Enter an amount in taka" })
  .min(0, "Can't be negative")
  .max(10_000_000, "That amount is too large")
  .multipleOf(0.01, "Use at most 2 decimals");

/** Taka per €1, stored as Decimal(10,4). */
export const rateSchema = z
  .number({ error: "Enter the rate in taka per €1" })
  .positive("Must be more than 0")
  .max(99_999, "That rate looks wrong")
  .multipleOf(0.0001, "Use at most 4 decimals");

export const searchSchema = z.string().trim().max(100, "Search is too long").optional();

export const limitSchema = z.coerce.number().int().min(1).max(200).default(50);

/** `from`/`to` query parameters: an inclusive range of business dates. */
export const dateRangeShape = {
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
};

export const isValidDateRange = (value: { from?: string | undefined; to?: string | undefined }) =>
  !value.from || !value.to || value.from <= value.to;

export const DATE_RANGE_ERROR = { error: "`from` must be on or before `to`", path: ["to"] };

/** For PATCH bodies: at least one field must be sent. */
export const hasSomeField = (value: Record<string, unknown>) =>
  Object.values(value).some((field) => field !== undefined);

export const NOTHING_TO_UPDATE = { error: "Nothing to update" };
