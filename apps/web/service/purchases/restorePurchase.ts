import type { IPurchaseView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { LEDGER_QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Undoes a delete (owner only). */
export const restorePurchase = (id: string) =>
  apiClient.post<IPurchaseView>(apiPath`/purchases/${id}/restore`);

export const useRestorePurchase = () =>
  useMutation({
    mutationFn: restorePurchase,
    meta: { invalidates: LEDGER_QUERY_KEYS },
  });
