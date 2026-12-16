import type { IDeletedView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Owner only. Undo with `restoreSale`. */
export const deleteSale = (id: string) => apiClient.delete<IDeletedView>(apiPath`/sales/${id}`);

/** The caller shows the "Sale deleted · Undo" toast. */
export const useDeleteSale = () =>
  useMutation({
    mutationFn: deleteSale,
    meta: {
      invalidates: [QUERY_KEYS.sales.all, QUERY_KEYS.products.all, QUERY_KEYS.summary.all],
      successToast: false,
    },
  });
