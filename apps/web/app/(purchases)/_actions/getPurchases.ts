import type { ICursorMeta, IPurchaseView } from "@stock-sales/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

export interface IPurchasesFilters {
  /** Matches the product's name or the shop. */
  q: string;
}

const PAGE_SIZE = 30;

/** One page of purchases, newest first. */
export const getPurchases = (
  { q, cursor }: IPurchasesFilters & { cursor?: string | undefined },
  signal?: AbortSignal,
) =>
  apiClient.get<IPurchaseView[], ICursorMeta>("/purchases", {
    query: { q, cursor, limit: PAGE_SIZE },
    signal,
  });

export const usePurchases = (filters: IPurchasesFilters) =>
  useInfiniteQuery({
    queryKey: QUERY_KEYS.purchases.list(filters),
    queryFn: ({ pageParam, signal }) => getPurchases({ ...filters, cursor: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.meta?.nextCursor ?? undefined,
    placeholderData: (previous) => previous,
  });
