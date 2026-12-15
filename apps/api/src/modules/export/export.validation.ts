import { periodQuerySchema } from "@stock-sales/shared";
import type { IRequestSchemas } from "../../middlewares/validateRequest.js";

export const ExportValidation = {
  download: { query: periodQuerySchema },
} satisfies Record<string, IRequestSchemas>;
