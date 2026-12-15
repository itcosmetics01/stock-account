import {
  createExpenseSchema,
  expenseListQuerySchema,
  updateExpenseSchema,
} from "@stock-sales/shared";
import type { IRequestSchemas } from "../../middlewares/validateRequest.js";
import { idParamsSchema } from "../../utils/commonSchemas.js";

export const ExpenseValidation = {
  list: { query: expenseListQuerySchema },
  getById: { params: idParamsSchema },
  create: { body: createExpenseSchema },
  update: { params: idParamsSchema, body: updateExpenseSchema },
  remove: { params: idParamsSchema },
  restore: { params: idParamsSchema },
} satisfies Record<string, IRequestSchemas>;
