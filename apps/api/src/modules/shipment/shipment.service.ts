import { toMinorUnits } from "@stock-sales/shared";
import { AppError } from "../../errors/AppError.js";
import { isUniqueViolation } from "../../errors/toAppError.js";
import type { Prisma, Shipment } from "../../generated/prisma/client.js";
import { type IDbClient, prisma } from "../../lib/prisma.js";
import { type IBusinessLedger, LedgerService } from "../../services/ledger.service.js";
import { dateRangeFilter, searchTerm, toDbDate } from "../../utils/dbValues.js";
import { SettingsService } from "../settings/settings.service.js";
import type {
  ICreateShipmentInput,
  IDeletedView,
  IShipmentListQuery,
  IShipmentView,
  IUpdateShipmentInput,
} from "./shipment.interface.js";
import { toShipmentView } from "./shipment.mapper.js";

const CODE_PATTERN = /^S(\d+)$/i;

/** A shipment of this business, or 404. Deleted ones only with `includeDeleted`. */
const findOwnedOrThrow = async (
  db: IDbClient,
  businessId: string,
  id: string,
  { includeDeleted = false } = {},
): Promise<Shipment> => {
  const shipment = await db.shipment.findFirst({
    where: { id, businessId, ...(!includeDeleted && { deletedAt: null }) },
  });
  if (!shipment) throw AppError.notFound("Shipment");
  return shipment;
};

/** "S{n+1}" where n is the highest "S…" code so far, deleted shipments included. */
const nextCode = async (db: IDbClient, businessId: string): Promise<string> => {
  const shipments = await db.shipment.findMany({ where: { businessId }, select: { code: true } });
  const highest = shipments.reduce((max, { code }) => {
    const number = CODE_PATTERN.exec(code)?.[1];
    return number === undefined ? max : Math.max(max, Number(number));
  }, 0);
  return `S${highest + 1}`;
};

/** Codes are unique per business, including deleted shipments (which can be restored). */
const assertCodeAvailable = async (db: IDbClient, businessId: string, code: string) => {
  const clash = await db.shipment.findFirst({ where: { businessId, code }, select: { id: true } });
  if (clash) throw AppError.conflict(`Shipment ${code} already exists`);
};

const purchaseCounts = (ledger: IBusinessLedger): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const purchase of ledger.input.purchases) {
    if (purchase.shipmentId !== null) {
      counts.set(purchase.shipmentId, (counts.get(purchase.shipmentId) ?? 0) + 1);
    }
  }
  return counts;
};

const toView = (shipment: Shipment, ledger: IBusinessLedger): IShipmentView =>
  toShipmentView(
    shipment,
    ledger.computed.shipments.get(shipment.id),
    purchaseCounts(ledger).get(shipment.id) ?? 0,
  );

/* --------------------------------- queries --------------------------------- */

const list = async (businessId: string, query: IShipmentListQuery): Promise<IShipmentView[]> => {
  const q = searchTerm(query.q);
  const where: Prisma.ShipmentWhereInput = {
    businessId,
    deletedAt: null,
    sentOn: dateRangeFilter(query),
    ...(query.status && { status: query.status }),
    ...(q !== undefined && {
      OR: [
        { code: { contains: q, mode: "insensitive" } },
        { notes: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [shipments, ledger] = await Promise.all([
    prisma.shipment.findMany({ where, orderBy: [{ sentOn: "desc" }, { createdAt: "desc" }] }),
    LedgerService.load(businessId),
  ]);
  const counts = purchaseCounts(ledger);
  return shipments.map((shipment) =>
    toShipmentView(
      shipment,
      ledger.computed.shipments.get(shipment.id),
      counts.get(shipment.id) ?? 0,
    ),
  );
};

const getById = async (businessId: string, id: string): Promise<IShipmentView> => {
  const [shipment, ledger] = await Promise.all([
    findOwnedOrThrow(prisma, businessId, id),
    LedgerService.load(businessId),
  ]);
  return toView(shipment, ledger);
};

/** For the "+ New shipment (S{n})" option of the Add stock form. */
const getNextCode = async (businessId: string): Promise<{ code: string }> => ({
  code: await nextCode(prisma, businessId),
});

/* --------------------------------- commands -------------------------------- */

const create = async (businessId: string, input: ICreateShipmentInput): Promise<IShipmentView> => {
  const eurToBdt = input.eurToBdt ?? (await SettingsService.getDefaultRate(prisma, businessId));
  if (input.code !== undefined) await assertCodeAvailable(prisma, businessId, input.code);

  // A generated code can be taken by a parallel request: then try the next one.
  for (let attempt = 1; ; attempt += 1) {
    const code = input.code ?? (await nextCode(prisma, businessId));
    try {
      const shipment = await prisma.shipment.create({
        data: {
          businessId,
          code,
          sentOn: toDbDate(input.sentOn),
          method: input.method,
          status: input.status,
          shippingEurCents: toMinorUnits(input.shippingEur),
          customsBdtPoisha: toMinorUnits(input.customsBdt),
          eurToBdt,
          notes: input.notes ?? null,
        },
      });
      return getById(businessId, shipment.id);
    } catch (error) {
      if (input.code !== undefined || attempt >= 3 || !isUniqueViolation(error)) throw error;
    }
  }
};

const update = async (
  businessId: string,
  id: string,
  input: IUpdateShipmentInput,
): Promise<IShipmentView> => {
  const existing = await findOwnedOrThrow(prisma, businessId, id);
  if (input.code !== undefined && input.code !== existing.code) {
    await assertCodeAvailable(prisma, businessId, input.code);
  }

  await prisma.shipment.update({
    where: { id, businessId },
    data: {
      code: input.code,
      sentOn: input.sentOn === undefined ? undefined : toDbDate(input.sentOn),
      method: input.method,
      status: input.status,
      shippingEurCents:
        input.shippingEur === undefined ? undefined : toMinorUnits(input.shippingEur),
      customsBdtPoisha: input.customsBdt === undefined ? undefined : toMinorUnits(input.customsBdt),
      eurToBdt: input.eurToBdt,
      notes: input.notes,
    },
  });
  return getById(businessId, id);
};

/** Soft delete. Refused while purchases still point at the shipment. */
const remove = async (businessId: string, id: string): Promise<IDeletedView> => {
  await findOwnedOrThrow(prisma, businessId, id);
  const purchaseCount = await prisma.purchase.count({
    where: { businessId, shipmentId: id, deletedAt: null },
  });
  if (purchaseCount > 0) {
    throw AppError.conflict(
      `This shipment still has ${purchaseCount} purchase${purchaseCount === 1 ? "" : "s"}. Move or delete them first.`,
    );
  }

  const deletedAt = new Date();
  await prisma.shipment.update({ where: { id, businessId }, data: { deletedAt } });
  return { id, deletedAt: deletedAt.toISOString() };
};

const restore = async (businessId: string, id: string): Promise<IShipmentView> => {
  const shipment = await findOwnedOrThrow(prisma, businessId, id, { includeDeleted: true });
  if (shipment.deletedAt) {
    await prisma.shipment.update({ where: { id, businessId }, data: { deletedAt: null } });
  }
  return getById(businessId, id);
};

export const ShipmentService = {
  list,
  getById,
  getNextCode,
  create,
  update,
  remove,
  restore,
  // used by other modules
  findOwnedOrThrow,
};
