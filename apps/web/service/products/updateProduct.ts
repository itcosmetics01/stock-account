import type { IProductView, IUpdateProductFormValues } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { LEDGER_QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Also archives (`archived: true`) and brings back (`archived: false`) a product. */
export const updateProduct = ({ id, input }: { id: string; input: IUpdateProductFormValues }) =>
  apiClient.patch<IProductView>(apiPath`/products/${id}`, input);

/** Names and prices show up in purchases, sales and profit, so every ledger view refreshes. */
export const useUpdateProduct = () =>
  useMutation({
    mutationFn: updateProduct,
    meta: { invalidates: LEDGER_QUERY_KEYS },
  });
