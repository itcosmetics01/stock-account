import type { Sale } from "../../generated/prisma/client.js";

export type {
  ICreateSaleInput,
  IDeletedView,
  ISaleListQuery,
  ISaleView,
  IUpdateSaleInput,
  IUpdateSaleStatusInput,
} from "@stock-sales/shared";

/** A sale row with what its view needs. */
export type ISaleRow = Sale & { product: { name: string } };
