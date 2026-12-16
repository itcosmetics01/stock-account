import type { IStockCountBatchInput, IStockCountResult } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** Stocktake: sets several products' stock to the counted numbers in one request. */
export const countStockBatch = (input: IStockCountBatchInput) =>
  apiClient.post<IStockCountResult[]>("/stock/count/batch", input);

/** Says how many products changed, e.g. "3 of 4 products adjusted". */
export const useCountStockBatch = () =>
  useMutation({
    mutationFn: countStockBatch,
    meta: { invalidates: [QUERY_KEYS.products.all, QUERY_KEYS.summary.all] },
  });
