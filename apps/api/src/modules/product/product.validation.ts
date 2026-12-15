import {
  barcodeSchema,
  createProductSchema,
  productListQuerySchema,
  updateProductSchema,
} from "@stock-sales/shared";
import { z } from "zod";
import type { IRequestSchemas } from "../../middlewares/validateRequest.js";
import { idParamsSchema } from "../../utils/commonSchemas.js";

export const ProductValidation = {
  list: { query: productListQuerySchema },
  getByBarcode: { params: z.strictObject({ code: barcodeSchema }) },
  getById: { params: idParamsSchema },
  create: { body: createProductSchema },
  update: { params: idParamsSchema, body: updateProductSchema },
  remove: { params: idParamsSchema },
} satisfies Record<string, IRequestSchemas>;
