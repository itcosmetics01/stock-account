import type { IStockCountInput, IStockCountResult } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** "Count stock": the API records the difference from the current stock as an adjustment. */
export const countStock = (input: IStockCountInput) =>
  apiClient.post<IStockCountResult>("/stock/count", input);

/** Says "Stock count saved", or "Stock already matches the count" when nothing changed. */
export const useCountStock = () =>
  useMutation({
    mutationFn: countStock,
    meta: { invalidates: [QUERY_KEYS.products.all, QUERY_KEYS.summary.all] },
  });
