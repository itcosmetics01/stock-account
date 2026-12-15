import type { IStockStatus } from "../costing.js";

/** Computed figures of a product. BDT amounts are rounded to whole poisha. */
export interface IProductStatsView {
  purchased: number;
  sold: number;
  returned: number;
  adjusted: number;
  inStock: number;
  /** Items bought without a price. When everything is unpriced the cost is unknown. */
  unpricedQuantity: number;
  avgCostBdtPoisha: number | null;
  stockValueBdtPoisha: number | null;
  marginBdtPoisha: number | null;
  stockStatus: IStockStatus;
}

export interface IProductView {
  id: string;
  name: string;
  barcode: string | null;
  category: string | null;
  sellPriceBdtPoisha: number | null;
  notes: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  stats: IProductStatsView;
}

export type IProductHistoryKind = "PURCHASE" | "SALE" | "RETURN" | "ADJUSTMENT";

export interface IProductHistoryEvent {
  kind: IProductHistoryKind;
  /** Id of the purchase, sale or adjustment. */
  id: string;
  date: string;
  /** The effect on stock: +12 bought, -4 sold, 0 for a returned sale, ±n for an adjustment. */
  stockChange: number;
  quantity: number;
  /** "Bought at Esselunga", "Sold to Rahim", "Stock count"... */
  label: string;
  createdAt: string;
}

export interface IProductDetailView extends IProductView {
  /** The last 20 events, newest first. */
  history: IProductHistoryEvent[];
}
