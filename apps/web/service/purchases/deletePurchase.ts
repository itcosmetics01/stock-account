import type { IDeletedView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { LEDGER_QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Owner only. Undo with `restorePurchase`. */
export const deletePurchase = (id: string) =>
  apiClient.delete<IDeletedView>(apiPath`/purchases/${id}`);

/** The caller shows the "Purchase deleted · Undo" toast. */
export const useDeletePurchase = () =>
  useMutation({
    mutationFn: deletePurchase,
    meta: { invalidates: LEDGER_QUERY_KEYS, successToast: false },
  });
