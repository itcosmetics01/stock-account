import { type ISaleFigures, roundMinor, roundMinorOrNull } from "@stock-sales/shared";
import { fromDbDate } from "../../utils/dbValues.js";
import type { ISaleRow, ISaleView } from "./sale.interface.js";

export const toSaleView = (sale: ISaleRow, figures: ISaleFigures | undefined): ISaleView => {
  const total = sale.quantity * sale.unitPriceBdtPoisha;
  const isReturned = sale.deliveryStatus === "RETURNED";
  return {
    id: sale.id,
    productId: sale.productId,
    productName: sale.product.name,
    quantity: sale.quantity,
    unitPriceBdtPoisha: sale.unitPriceBdtPoisha,
    totalBdtPoisha: total,
    customerName: sale.customerName,
    customerPhone: sale.customerPhone,
    paymentStatus: sale.paymentStatus,
    paymentMethod: sale.paymentMethod,
    deliveryStatus: sale.deliveryStatus,
    soldOn: fromDbDate(sale.soldOn),
    notes: sale.notes,
    createdAt: sale.createdAt.toISOString(),
    updatedAt: sale.updatedAt.toISOString(),
    revenueBdtPoisha: roundMinor(figures?.revenueBdtPoisha ?? (isReturned ? 0 : total)),
    cogsBdtPoisha: roundMinorOrNull(figures?.cogsBdtPoisha ?? null),
    profitBdtPoisha: roundMinorOrNull(figures?.profitBdtPoisha ?? null),
  };
};
