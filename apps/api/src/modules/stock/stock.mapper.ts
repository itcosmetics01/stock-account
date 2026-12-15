import { fromDbDate } from "../../utils/dbValues.js";
import type { IAdjustmentRow, IAdjustmentView } from "./stock.interface.js";

export const toAdjustmentView = (adjustment: IAdjustmentRow): IAdjustmentView => ({
  id: adjustment.id,
  productId: adjustment.productId,
  productName: adjustment.product.name,
  delta: adjustment.delta,
  reason: adjustment.reason,
  adjustedOn: fromDbDate(adjustment.adjustedOn),
  createdAt: adjustment.createdAt.toISOString(),
});
