/**
 * Business dates are plain calendar dates ("YYYY-MM-DD"), stored in Postgres as `date`.
 * "Today" is taken in the business time zone, so an entry made late in the evening in Italy
 * gets the Italian date.
 */

export const BUSINESS_TIME_ZONE = "Europe/Rome";

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

interface IDateParts {
  year: number;
  month: number; // 1-12
  day: number;
}

const pad2 = (value: number): string => String(value).padStart(2, "0");

const parseIsoDate = (isoDate: string): IDateParts => {
  const match = ISO_DATE_PATTERN.exec(isoDate);
  if (!match) throw new Error(`Expected a date like 2026-12-14, got "${isoDate}"`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
};

const toIsoDate = ({ year, month, day }: IDateParts): string =>
  `${year}-${pad2(month)}-${pad2(day)}`;

const daysInMonth = (year: number, month: number): number =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

/** Today's date ("YYYY-MM-DD") in the business time zone. */
export const todayIsoDate = (now: Date = new Date(), timeZone = BUSINESS_TIME_ZONE): string => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
};

/** "2026-12-14" → "14 Dec" (add the year with `withYear`). */
export const formatShortDate = (isoDate: string, options: { withYear?: boolean } = {}): string => {
  const { year, month, day } = parseIsoDate(isoDate);
  const label = `${day} ${MONTH_NAMES[month - 1] ?? ""}`;
  return options.withYear ? `${label} ${year}` : label;
};

/** "2026-12-14" → a Date at UTC midnight, the value Prisma expects for a `@db.Date` column. */
export const isoDateToDate = (isoDate: string): Date => {
  parseIsoDate(isoDate); // validates the format
  return new Date(`${isoDate}T00:00:00.000Z`);
};

/** A `@db.Date` value from Prisma (UTC midnight) → "2026-12-14". */
export const dateToIsoDate = (date: Date): string => date.toISOString().slice(0, 10);

/* ---------------------------------- periods --------------------------------- */

export const PERIOD_PRESETS = ["this_month", "last_month", "this_year", "all_time"] as const;
export type IPeriodPreset = (typeof PERIOD_PRESETS)[number];

export const PERIOD_PRESET_LABELS: Record<IPeriodPreset, string> = {
  this_month: "This month",
  last_month: "Last month",
  this_year: "This year",
  all_time: "All time",
};

/** An inclusive date range. `null` means open-ended on that side. */
export interface IPeriod {
  from: string | null;
  to: string | null;
}

export const resolvePeriodPreset = (
  preset: IPeriodPreset,
  today: string = todayIsoDate(),
): IPeriod => {
  const { year, month } = parseIsoDate(today);
  switch (preset) {
    case "this_month":
      return {
        from: toIsoDate({ year, month, day: 1 }),
        to: toIsoDate({ year, month, day: daysInMonth(year, month) }),
      };
    case "last_month": {
      const lastYear = month === 1 ? year - 1 : year;
      const lastMonth = month === 1 ? 12 : month - 1;
      return {
        from: toIsoDate({ year: lastYear, month: lastMonth, day: 1 }),
        to: toIsoDate({ year: lastYear, month: lastMonth, day: daysInMonth(lastYear, lastMonth) }),
      };
    }
    case "this_year":
      return { from: `${year}-01-01`, to: `${year}-12-31` };
    case "all_time":
      return { from: null, to: null };
  }
};

/** True when `isoDate` falls inside the (inclusive) period. ISO dates compare correctly as strings. */
export const isInPeriod = (isoDate: string, period: IPeriod): boolean =>
  (period.from === null || isoDate >= period.from) && (period.to === null || isoDate <= period.to);

/**
 * Turns `?preset=` / `?from=&to=` into a period. Explicit dates win over the preset;
 * with neither, the period is "this month".
 */
export const resolvePeriodQuery = (
  query: { preset?: IPeriodPreset | undefined; from?: string | undefined; to?: string | undefined },
  today: string = todayIsoDate(),
): { period: IPeriod; preset: IPeriodPreset | null } => {
  if (query.from !== undefined || query.to !== undefined) {
    return { period: { from: query.from ?? null, to: query.to ?? null }, preset: null };
  }
  const preset = query.preset ?? "this_month";
  return { period: resolvePeriodPreset(preset, today), preset };
};
