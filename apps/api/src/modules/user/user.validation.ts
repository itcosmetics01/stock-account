import { createUserSchema, updateUserSchema } from "@stock-sales/shared";
import type { IRequestSchemas } from "../../middlewares/validateRequest.js";
import { idParamsSchema } from "../../utils/commonSchemas.js";

export const UserValidation = {
  create: { body: createUserSchema },
  update: { params: idParamsSchema, body: updateUserSchema },
  remove: { params: idParamsSchema },
} satisfies Record<string, IRequestSchemas>;
