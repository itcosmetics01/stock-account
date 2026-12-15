import type { Business } from "../../generated/prisma/client.js";
import { decimalToNumber } from "../../utils/dbValues.js";
import type { ISettingsView } from "./settings.interface.js";

export const toSettingsView = (business: Business): ISettingsView => ({
  businessId: business.id,
  name: business.name,
  eurToBdt: decimalToNumber(business.eurToBdt),
  lowStockThreshold: business.lowStockThreshold,
});
