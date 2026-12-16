import type { ICreatePurchaseFormValues, IPurchaseView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { LEDGER_QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** "Add stock". With `newProduct` it creates the product too. */
export const createPurchase = (input: ICreatePurchaseFormValues) =>
  apiClient.post<IPurchaseView>("/purchases", input);

/** A purchase changes stock, costs and profit everywhere. */
export const useCreatePurchase = () =>
  useMutation({
    mutationFn: createPurchase,
    meta: { invalidates: LEDGER_QUERY_KEYS },
  });
