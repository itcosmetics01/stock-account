import { type IDbClient, prisma } from "../../lib/prisma.js";
import { decimalToNumber } from "../../utils/dbValues.js";
import type { ISettingsView, IUpdateSettingsInput } from "./settings.interface.js";
import { toSettingsView } from "./settings.mapper.js";

const get = async (businessId: string): Promise<ISettingsView> =>
  toSettingsView(await prisma.business.findUniqueOrThrow({ where: { id: businessId } }));

/** A new rate applies to new entries only: past records keep the rate they were saved with. */
const update = async (businessId: string, input: IUpdateSettingsInput): Promise<ISettingsView> =>
  toSettingsView(
    await prisma.business.update({
      where: { id: businessId },
      data: {
        name: input.name,
        eurToBdt: input.eurToBdt,
        lowStockThreshold: input.lowStockThreshold,
      },
    }),
  );

/** The business's current rate: the default for new purchases, shipments and euro expenses. */
const getDefaultRate = async (db: IDbClient, businessId: string): Promise<number> => {
  const business = await db.business.findUniqueOrThrow({
    where: { id: businessId },
    select: { eurToBdt: true },
  });
  return decimalToNumber(business.eurToBdt);
};

export const SettingsService = { get, update, getDefaultRate };
