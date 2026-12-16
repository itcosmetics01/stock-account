import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/**
 * Deletes a product for good (owner only). Only possible while it has no purchases, sales or
 * counts; otherwise the API answers with a message suggesting to archive it.
 */
export const deleteProduct = (id: string) =>
  apiClient.delete<{ id: string }>(apiPath`/products/${id}`);

export const useDeleteProduct = () =>
  useMutation({
    mutationFn: deleteProduct,
    meta: { invalidates: [QUERY_KEYS.products.all, QUERY_KEYS.summary.all] },
  });
