import { dateToIsoDate, isoDateToDate, todayIsoDate, toMinorUnits } from "@stock-sales/shared";
import type { Prisma } from "../generated/prisma/client.js";

/** "YYYY-MM-DD" → value for a `@db.Date` column. Without a date: today in Europe/Rome. */
export const toDbDate = (isoDate?: string): Date => isoDateToDate(isoDate ?? todayIsoDate());

/** A `@db.Date` value → "YYYY-MM-DD". */
export const fromDbDate = (date: Date): string => dateToIsoDate(date);

export const toIsoOrNull = (date: Date | null): string | null => date?.toISOString() ?? null;

export const decimalToNumber = (value: Prisma.Decimal): number => value.toNumber();

export const decimalToNumberOrNull = (value: Prisma.Decimal | null): number | null =>
  value === null ? null : value.toNumber();

/** For `contains` searches: an empty or missing `q` means "no filter". */
export const searchTerm = (q: string | undefined): string | undefined =>
  q === undefined || q === "" ? undefined : q;

/** A `from`/`to` range (inclusive) → a Prisma filter for a `@db.Date` column, or no filter. */
export const dateRangeFilter = ({
  from,
  to,
}: {
  from?: string | null | undefined;
  to?: string | null | undefined;
}): { gte?: Date; lte?: Date } | undefined => {
  if (!from && !to) return undefined;
  return {
    ...(from && { gte: isoDateToDate(from) }),
    ...(to && { lte: isoDateToDate(to) }),
  };
};

/** Money for a create: major units → minor units, missing → null. */
export const toMinorOrNull = (amount: number | null | undefined): number | null =>
  amount == null ? null : toMinorUnits(amount);

/** Money for a PATCH: undefined = leave unchanged, null = clear, number → minor units. */
export const toMinorPatch = (amount: number | null | undefined): number | null | undefined =>
  amount === undefined ? undefined : toMinorOrNull(amount);
