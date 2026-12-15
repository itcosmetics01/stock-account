import type { StockAdjustment } from "../../generated/prisma/client.js";

export type {
  IAdjustmentListQuery,
  IAdjustmentView,
  ICreateAdjustmentInput,
  IDeletedView,
  IStockCountBatchInput,
  IStockCountInput,
  IStockCountResult,
} from "@stock-sales/shared";

/** An adjustment row with what its view needs. */
export type IAdjustmentRow = StockAdjustment & { product: { name: string } };

export interface ICountItem {
  productId: string;
  counted: number;
}
