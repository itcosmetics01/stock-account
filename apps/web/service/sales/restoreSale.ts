import type { ISaleView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Undoes a delete (owner only). */
export const restoreSale = (id: string) => apiClient.post<ISaleView>(apiPath`/sales/${id}/restore`);

export const useRestoreSale = () =>
  useMutation({
    mutationFn: restoreSale,
    meta: { invalidates: [QUERY_KEYS.sales.all, QUERY_KEYS.products.all, QUERY_KEYS.summary.all] },
  });
