import {
  createSaleSchema,
  saleListQuerySchema,
  updateSaleSchema,
  updateSaleStatusSchema,
} from "@stock-sales/shared";
import type { IRequestSchemas } from "../../middlewares/validateRequest.js";
import { idParamsSchema } from "../../utils/commonSchemas.js";

export const SaleValidation = {
  list: { query: saleListQuerySchema },
  getById: { params: idParamsSchema },
  create: { body: createSaleSchema },
  update: { params: idParamsSchema, body: updateSaleSchema },
  updateStatus: { params: idParamsSchema, body: updateSaleStatusSchema },
  remove: { params: idParamsSchema },
  restore: { params: idParamsSchema },
} satisfies Record<string, IRequestSchemas>;
