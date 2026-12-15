import { updateSettingsSchema } from "@stock-sales/shared";
import type { IRequestSchemas } from "../../middlewares/validateRequest.js";

export const SettingsValidation = {
  update: { body: updateSettingsSchema },
} satisfies Record<string, IRequestSchemas>;
