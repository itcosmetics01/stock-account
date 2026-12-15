import {
  adjustmentListQuerySchema,
  createAdjustmentSchema,
  stockCountBatchSchema,
  stockCountSchema,
} from "@stock-sales/shared";
import type { IRequestSchemas } from "../../middlewares/validateRequest.js";
import { idParamsSchema } from "../../utils/commonSchemas.js";

export const StockValidation = {
  count: { body: stockCountSchema },
  countBatch: { body: stockCountBatchSchema },
  listAdjustments: { query: adjustmentListQuerySchema },
  createAdjustment: { body: createAdjustmentSchema },
  removeAdjustment: { params: idParamsSchema },
  restoreAdjustment: { params: idParamsSchema },
} satisfies Record<string, IRequestSchemas>;
