import {
  createPurchaseSchema,
  purchaseListQuerySchema,
  updatePurchaseSchema,
} from "@stock-sales/shared";
import type { IRequestSchemas } from "../../middlewares/validateRequest.js";
import { idParamsSchema } from "../../utils/commonSchemas.js";

export const PurchaseValidation = {
  list: { query: purchaseListQuerySchema },
  getById: { params: idParamsSchema },
  create: { body: createPurchaseSchema },
  update: { params: idParamsSchema, body: updatePurchaseSchema },
  remove: { params: idParamsSchema },
  restore: { params: idParamsSchema },
} satisfies Record<string, IRequestSchemas>;
