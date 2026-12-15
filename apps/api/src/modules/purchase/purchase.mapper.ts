import { type IPurchaseCosting, roundMinorOrNull } from "@stock-sales/shared";
import { decimalToNumber, fromDbDate } from "../../utils/dbValues.js";
import type { IPurchaseRow, IPurchaseView } from "./purchase.interface.js";

export const toPurchaseView = (
  purchase: IPurchaseRow,
  costing: IPurchaseCosting | undefined,
): IPurchaseView => ({
  id: purchase.id,
  productId: purchase.productId,
  productName: purchase.product.name,
  shipmentId: purchase.shipmentId,
  shipmentCode: purchase.shipment?.code ?? null,
  quantity: purchase.quantity,
  unitPriceEurCents: purchase.unitPriceEurCents,
  totalEurCents:
    purchase.unitPriceEurCents === null ? null : purchase.unitPriceEurCents * purchase.quantity,
  eurToBdt: decimalToNumber(purchase.eurToBdt),
  shop: purchase.shop,
  purchasedOn: fromDbDate(purchase.purchasedOn),
  notes: purchase.notes,
  createdAt: purchase.createdAt.toISOString(),
  updatedAt: purchase.updatedAt.toISOString(),
  landedUnitCostBdtPoisha: roundMinorOrNull(costing?.landedUnitCostBdtPoisha ?? null),
  landedTotalBdtPoisha: roundMinorOrNull(costing?.landedTotalBdtPoisha ?? null),
});
