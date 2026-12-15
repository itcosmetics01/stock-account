import { type IProductStats, roundMinor, roundMinorOrNull } from "@stock-sales/shared";
import type { Product, Purchase, Sale, StockAdjustment } from "../../generated/prisma/client.js";
import { fromDbDate, toIsoOrNull } from "../../utils/dbValues.js";
import type { IProductHistoryEvent, IProductView } from "./product.interface.js";

const NO_STATS: IProductStats = {
  productId: "",
  purchased: 0,
  sold: 0,
  returned: 0,
  adjusted: 0,
  inStock: 0,
  unpricedQuantity: 0,
  avgCostBdtPoisha: null,
  stockValueBdtPoisha: 0,
  marginBdtPoisha: null,
  stockStatus: "out",
};

export const toProductView = (product: Product, stats: IProductStats = NO_STATS): IProductView => ({
  id: product.id,
  name: product.name,
  barcode: product.barcode,
  category: product.category,
  sellPriceBdtPoisha: product.sellPriceBdtPoisha,
  notes: product.notes,
  archivedAt: toIsoOrNull(product.archivedAt),
  createdAt: product.createdAt.toISOString(),
  updatedAt: product.updatedAt.toISOString(),
  stats: {
    purchased: stats.purchased,
    sold: stats.sold,
    returned: stats.returned,
    adjusted: stats.adjusted,
    inStock: stats.inStock,
    unpricedQuantity: stats.unpricedQuantity,
    avgCostBdtPoisha: roundMinorOrNull(stats.avgCostBdtPoisha),
    stockValueBdtPoisha: roundMinorOrNull(stats.stockValueBdtPoisha),
    marginBdtPoisha: roundMinorOrNull(stats.marginBdtPoisha),
    stockStatus: stats.stockStatus,
  },
});

type IPurchaseWithShipment = Purchase & { shipment: { code: string } | null };

export const purchaseToHistoryEvent = (purchase: IPurchaseWithShipment): IProductHistoryEvent => {
  const where = [purchase.shop && `at ${purchase.shop}`, purchase.shipment?.code]
    .filter(Boolean)
    .join(" · ");
  return {
    kind: "PURCHASE",
    id: purchase.id,
    date: fromDbDate(purchase.purchasedOn),
    stockChange: purchase.quantity,
    quantity: purchase.quantity,
    label: where ? `Bought ${where}` : "Bought",
    createdAt: purchase.createdAt.toISOString(),
  };
};

export const saleToHistoryEvent = (sale: Sale): IProductHistoryEvent => {
  const isReturn = sale.deliveryStatus === "RETURNED";
  const verb = isReturn ? "Returned" : "Sold";
  return {
    kind: isReturn ? "RETURN" : "SALE",
    id: sale.id,
    date: fromDbDate(sale.soldOn),
    stockChange: isReturn ? 0 : -sale.quantity,
    quantity: sale.quantity,
    label: sale.customerName ? `${verb} · ${sale.customerName}` : verb,
    createdAt: sale.createdAt.toISOString(),
  };
};

export const adjustmentToHistoryEvent = (adjustment: StockAdjustment): IProductHistoryEvent => ({
  kind: "ADJUSTMENT",
  id: adjustment.id,
  date: fromDbDate(adjustment.adjustedOn),
  stockChange: adjustment.delta,
  quantity: Math.abs(adjustment.delta),
  label: adjustment.reason,
  createdAt: adjustment.createdAt.toISOString(),
});

/** Stock value of a product, for places that only need the number. */
export const stockValueOf = (stats: IProductStats | undefined): number =>
  roundMinor(stats?.stockValueBdtPoisha ?? 0);
