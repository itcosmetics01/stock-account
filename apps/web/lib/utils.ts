import type { IChoiceOption } from "@/lib/types";

/** Joins and merges Tailwind classes (shadcn's helper). */
export { cn } from "cn";

/** `pluralize(1, "sale")` → "1 sale", `pluralize(3, "sale")` → "3 sales". */
export const pluralize = (count: number, singular: string, plural = `${singular}s`): string =>
  `${count.toLocaleString("en-IN")} ${count === 1 ? singular : plural}`;

/** `{ PAID: "Paid", PENDING: "Pending" }` → chip options, in the order of `values`. */
export const toOptions = <TValue extends string>(
  values: readonly TValue[],
  labels: Record<TValue, string>,
): IChoiceOption<TValue>[] => values.map((value) => ({ value, label: labels[value] }));

/** A signed stock change for history rows: +12, −4, 0. Uses a real minus sign. */
export const formatSignedCount = (value: number): string =>
  value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0";
