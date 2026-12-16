import type { ISaleFilter } from "@stock-sales/shared";

export const SALE_FILTER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "unpaid", label: "Unpaid" },
  { value: "to_deliver", label: "To deliver" },
] as const satisfies readonly { value: ISaleFilter; label: string }[];

/** `?filter=` from the URL, or "all" when it is missing or unknown. */
export const parseSaleFilter = (value: string | null): ISaleFilter =>
  SALE_FILTER_OPTIONS.find((option) => option.value === value)?.value ?? "all";

/** What each filter's empty list says. */
export const SALE_FILTER_EMPTY_STATES: Record<ISaleFilter, { title: string; description: string }> =
  {
    all: { title: "No sales yet", description: "Tap Sell when you sell something." },
    unpaid: {
      title: "Nobody owes you anything",
      description: "Sales that aren't paid yet show up here.",
    },
    to_deliver: {
      title: "Nothing to deliver",
      description: "Sales waiting to be delivered show up here.",
    },
  };
