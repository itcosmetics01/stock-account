import type { IProductView } from "@stock-sales/shared";
import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/**
 * Every product, archived ones included, with its stock figures. Screens search and filter this
 * one list in the browser (see utils/productSearch.ts), so typing in a search box is instant.
 */
export const getProducts = (signal?: AbortSignal) =>
  apiClient.get<IProductView[]>("/products", { query: { includeArchived: true }, signal });

export const useProducts = () =>
  useQuery({
    queryKey: QUERY_KEYS.products.list,
    queryFn: async ({ signal }) => (await getProducts(signal)).data,
  });
