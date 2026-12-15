import { loginSchema } from "@stock-sales/shared";
import type { IRequestSchemas } from "../../middlewares/validateRequest.js";

export const AuthValidation = {
  login: { body: loginSchema },
} satisfies Record<string, IRequestSchemas>;
