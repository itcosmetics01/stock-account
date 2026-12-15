import type { INewProductInput } from "@stock-sales/shared";

export type {
  ICreateProductInput,
  INewProductInput,
  IProductDetailView,
  IProductHistoryEvent,
  IProductListQuery,
  IProductView,
  IUpdateProductInput,
} from "@stock-sales/shared";

/** A purchase or sale names an existing product or creates one inline (`newProduct`). */
export interface IProductChoice {
  productId?: string | undefined;
  newProduct?: INewProductInput | undefined;
}
