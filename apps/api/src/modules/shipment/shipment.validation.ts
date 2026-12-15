import {
  createShipmentSchema,
  shipmentListQuerySchema,
  updateShipmentSchema,
} from "@stock-sales/shared";
import type { IRequestSchemas } from "../../middlewares/validateRequest.js";
import { idParamsSchema } from "../../utils/commonSchemas.js";

export const ShipmentValidation = {
  list: { query: shipmentListQuerySchema },
  getById: { params: idParamsSchema },
  create: { body: createShipmentSchema },
  update: { params: idParamsSchema, body: updateShipmentSchema },
  remove: { params: idParamsSchema },
  restore: { params: idParamsSchema },
} satisfies Record<string, IRequestSchemas>;
