import type { Purchase } from "../../generated/prisma/client.js";

export type {
  ICreatePurchaseInput,
  IDeletedView,
  IPurchaseListQuery,
  IPurchaseView,
  IUpdatePurchaseInput,
} from "@stock-sales/shared";

/** A purchase row with what its view needs. */
export type IPurchaseRow = Purchase & {
  product: { name: string };
  shipment: { code: string } | null;
};
