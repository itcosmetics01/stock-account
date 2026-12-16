import type { ICreateSaleFormValues, ISaleView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** "Sell". With `newProduct` it creates the product too. */
export const createSale = (input: ICreateSaleFormValues) =>
  apiClient.post<ISaleView>("/sales", input);

/** A sale changes stock and profit. */
export const useCreateSale = () =>
  useMutation({
    mutationFn: createSale,
    meta: { invalidates: [QUERY_KEYS.sales.all, QUERY_KEYS.products.all, QUERY_KEYS.summary.all] },
  });
