import type { IPurchaseView, IUpdatePurchaseFormValues } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { LEDGER_QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

export const updatePurchase = ({ id, input }: { id: string; input: IUpdatePurchaseFormValues }) =>
  apiClient.patch<IPurchaseView>(apiPath`/purchases/${id}`, input);

export const useUpdatePurchase = () =>
  useMutation({
    mutationFn: updatePurchase,
    meta: { invalidates: LEDGER_QUERY_KEYS },
  });
