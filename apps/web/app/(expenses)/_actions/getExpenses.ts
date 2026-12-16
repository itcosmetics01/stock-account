import type { ICursorMeta, IExpenseView } from "@stock-sales/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

const PAGE_SIZE = 30;

/** One page of expenses, newest first. */
export const getExpenses = (cursor: string | undefined, signal?: AbortSignal) =>
  apiClient.get<IExpenseView[], ICursorMeta>("/expenses", {
    query: { cursor, limit: PAGE_SIZE },
    signal,
  });

export const useExpenses = () =>
  useInfiniteQuery({
    queryKey: QUERY_KEYS.expenses.list({}),
    queryFn: ({ pageParam, signal }) => getExpenses(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.meta?.nextCursor ?? undefined,
  });
