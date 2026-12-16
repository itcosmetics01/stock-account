import type { ICreateProductFormValues, IProductView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

export const createProduct = (input: ICreateProductFormValues) =>
  apiClient.post<IProductView>("/products", input);

export const useCreateProduct = () =>
  useMutation({
    mutationFn: createProduct,
    meta: { invalidates: [QUERY_KEYS.products.all] },
  });
