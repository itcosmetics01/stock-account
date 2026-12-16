import type { ISaleView, IUpdateSaleFormValues } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

export const updateSale = ({ id, input }: { id: string; input: IUpdateSaleFormValues }) =>
  apiClient.patch<ISaleView>(apiPath`/sales/${id}`, input);

export const useUpdateSale = () =>
  useMutation({
    mutationFn: updateSale,
    meta: { invalidates: [QUERY_KEYS.sales.all, QUERY_KEYS.products.all, QUERY_KEYS.summary.all] },
  });
