import type { IPeriodQuery, ISummaryView } from "@stock-sales/shared";
import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** Profit, sales, money owed, stock and cash spent for a period. */
export const getSummary = (period: IPeriodQuery, signal?: AbortSignal) =>
  apiClient.get<ISummaryView>("/summary", { query: { ...period }, signal });

export const useSummary = (period: IPeriodQuery) =>
  useQuery({
    queryKey: QUERY_KEYS.summary.period(period),
    queryFn: async ({ signal }) => (await getSummary(period, signal)).data,
    // Keep the old figures on screen while another period loads.
    placeholderData: (previous) => previous,
  });
