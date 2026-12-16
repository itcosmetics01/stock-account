import type { IProductView } from "@stock-sales/shared";
import { apiClient, apiPath, isApiError } from "@/utils/apiClient";

/** The product with this barcode, or `null` when there is none (a new product to add). */
export const findProductByBarcode = async (barcode: string): Promise<IProductView | null> => {
  try {
    return (await apiClient.get<IProductView>(apiPath`/products/by-barcode/${barcode}`)).data;
  } catch (error) {
    if (isApiError(error) && error.code === "NOT_FOUND") return null;
    throw error;
  }
};
