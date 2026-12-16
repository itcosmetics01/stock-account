import type { IPeriodQuery } from "@stock-sales/shared";
import type { QueryKey } from "@tanstack/react-query";

/**
 * Every TanStack Query key in one place. Each key starts with its resource, so invalidating
 * `QUERY_KEYS.sales.all` refreshes every sales list, whatever its filters.
 */
export const QUERY_KEYS = {
  me: ["me"],
  summary: {
    all: ["summary"],
    period: (period: IPeriodQuery) => ["summary", period],
  },
  products: {
    all: ["products"],
    /** The whole product list (archived included): screens filter it in the browser. */
    list: ["products", "list"],
    detail: (id: string) => ["products", "detail", id],
  },
  purchases: {
    all: ["purchases"],
    list: (filters: object) => ["purchases", "list", filters],
  },
  sales: {
    all: ["sales"],
    lists: ["sales", "list"],
    list: (filters: object) => ["sales", "list", filters],
  },
  shipments: {
    all: ["shipments"],
    list: ["shipments", "list"],
    nextCode: ["shipments", "next-code"],
  },
  expenses: {
    all: ["expenses"],
    list: (filters: object) => ["expenses", "list", filters],
  },
  users: ["users"],
} as const satisfies Record<string, unknown>;

/**
 * Everything derived from the ledger. A purchase, shipment or product change can move costs,
 * profit and stock on every screen, so those writes refresh all of these.
 */
export const LEDGER_QUERY_KEYS: readonly QueryKey[] = [
  QUERY_KEYS.products.all,
  QUERY_KEYS.purchases.all,
  QUERY_KEYS.sales.all,
  QUERY_KEYS.shipments.all,
  QUERY_KEYS.summary.all,
];
