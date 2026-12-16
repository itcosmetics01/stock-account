import type { ICursorMeta, ISaleFilter, ISaleView } from "@stock-sales/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

export interface ISalesFilters {
  filter: ISaleFilter;
  /** Matches the customer's name or phone, or the product's name. */
  q: string;
}

const PAGE_SIZE = 30;

/** One page of sales, newest first. Pass `meta.nextCursor` back as `cursor` for the next page. */
export const getSales = (
  { filter, q, cursor }: ISalesFilters & { cursor?: string | undefined },
  signal?: AbortSignal,
) =>
  apiClient.get<ISaleView[], ICursorMeta>("/sales", {
    query: { filter, q, cursor, limit: PAGE_SIZE },
    signal,
  });

export type ISalesPage = Awaited<ReturnType<typeof getSales>>;

export const useSales = (filters: ISalesFilters) =>
  useInfiniteQuery({
    queryKey: QUERY_KEYS.sales.list(filters),
    queryFn: ({ pageParam, signal }) => getSales({ ...filters, cursor: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.meta?.nextCursor ?? undefined,
    // Keep the current rows on screen while another filter or search loads.
    placeholderData: (previous) => previous,
  });
