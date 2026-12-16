import type { IProductDetailView } from "@stock-sales/shared";
import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** One product with its figures and its last 20 history events. */
export const getProduct = (id: string, signal?: AbortSignal) =>
  apiClient.get<IProductDetailView>(apiPath`/products/${id}`, { signal });

export const useProduct = (id: string | undefined) =>
  useQuery({
    queryKey: QUERY_KEYS.products.detail(id ?? ""),
    queryFn: async ({ signal }) => (await getProduct(id ?? "", signal)).data,
    enabled: Boolean(id),
  });
