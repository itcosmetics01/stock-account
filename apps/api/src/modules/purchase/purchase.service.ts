import type { ICursorMeta } from "@stock-sales/shared";
import { AppError } from "../../errors/AppError.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { type IDbClient, prisma } from "../../lib/prisma.js";
import { LedgerService } from "../../services/ledger.service.js";
import {
  dateRangeFilter,
  searchTerm,
  toDbDate,
  toMinorOrNull,
  toMinorPatch,
} from "../../utils/dbValues.js";
import { cursorArgs, toPage } from "../../utils/pagination.js";
import { ProductService } from "../product/product.service.js";
import { SettingsService } from "../settings/settings.service.js";
import { ShipmentService } from "../shipment/shipment.service.js";
import type {
  ICreatePurchaseInput,
  IDeletedView,
  IPurchaseListQuery,
  IPurchaseRow,
  IPurchaseView,
  IUpdatePurchaseInput,
} from "./purchase.interface.js";
import { toPurchaseView } from "./purchase.mapper.js";

const include = {
  product: { select: { name: true } },
  shipment: { select: { code: true } },
} satisfies Prisma.PurchaseInclude;

/** A purchase of this business with its product and shipment, or 404. */
const findOwnedOrThrow = async (
  db: IDbClient,
  businessId: string,
  id: string,
  { includeDeleted = false } = {},
): Promise<IPurchaseRow> => {
  const purchase = await db.purchase.findFirst({
    where: { id, businessId, ...(!includeDeleted && { deletedAt: null }) },
    include,
  });
  if (!purchase) throw AppError.notFound("Purchase");
  return purchase;
};

/* --------------------------------- queries --------------------------------- */

const list = async (
  businessId: string,
  query: IPurchaseListQuery,
): Promise<{ items: IPurchaseView[]; meta: ICursorMeta }> => {
  const q = searchTerm(query.q);
  const where: Prisma.PurchaseWhereInput = {
    businessId,
    deletedAt: null,
    purchasedOn: dateRangeFilter(query),
    ...(query.productId && { productId: query.productId }),
    ...(query.shipmentId && { shipmentId: query.shipmentId }),
    ...(q !== undefined && {
      OR: [
        { product: { name: { contains: q, mode: "insensitive" } } },
        { shop: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [rows, ledger] = await Promise.all([
    prisma.purchase.findMany({
      where,
      include,
      orderBy: [{ purchasedOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      ...cursorArgs(query),
    }),
    LedgerService.load(businessId),
  ]);

  const page = toPage(rows, query.limit);
  return {
    items: page.rows.map((row) => toPurchaseView(row, ledger.computed.purchases.get(row.id))),
    meta: page.meta,
  };
};

const getById = async (businessId: string, id: string): Promise<IPurchaseView> => {
  const [purchase, ledger] = await Promise.all([
    findOwnedOrThrow(prisma, businessId, id),
    LedgerService.load(businessId),
  ]);
  return toPurchaseView(purchase, ledger.computed.purchases.get(purchase.id));
};

/* --------------------------------- commands -------------------------------- */

/** Adds stock. With `newProduct`, the product is created in the same transaction. */
const create = async (businessId: string, input: ICreatePurchaseInput): Promise<IPurchaseView> => {
  const purchaseId = await prisma.$transaction(async (tx) => {
    const productId = await ProductService.resolveProductId(tx, businessId, input);
    if (input.shipmentId) await ShipmentService.findOwnedOrThrow(tx, businessId, input.shipmentId);
    const eurToBdt = input.eurToBdt ?? (await SettingsService.getDefaultRate(tx, businessId));

    const purchase = await tx.purchase.create({
      data: {
        businessId,
        productId,
        shipmentId: input.shipmentId ?? null,
        quantity: input.quantity,
        unitPriceEurCents: toMinorOrNull(input.unitPriceEur),
        eurToBdt,
        shop: input.shop ?? null,
        purchasedOn: toDbDate(input.purchasedOn),
        notes: input.notes ?? null,
      },
    });
    return purchase.id;
  });
  return getById(businessId, purchaseId);
};

const update = async (
  businessId: string,
  id: string,
  input: IUpdatePurchaseInput,
): Promise<IPurchaseView> => {
  await prisma.$transaction(async (tx) => {
    await findOwnedOrThrow(tx, businessId, id);
    if (input.productId) await ProductService.findOwnedOrThrow(tx, businessId, input.productId);
    if (input.shipmentId) await ShipmentService.findOwnedOrThrow(tx, businessId, input.shipmentId);

    await tx.purchase.update({
      where: { id, businessId },
      data: {
        productId: input.productId,
        shipmentId: input.shipmentId,
        quantity: input.quantity,
        unitPriceEurCents: toMinorPatch(input.unitPriceEur),
        eurToBdt: input.eurToBdt,
        shop: input.shop,
        purchasedOn: input.purchasedOn === undefined ? undefined : toDbDate(input.purchasedOn),
        notes: input.notes,
      },
    });
  });
  return getById(businessId, id);
};

const remove = async (businessId: string, id: string): Promise<IDeletedView> => {
  await findOwnedOrThrow(prisma, businessId, id);
  const deletedAt = new Date();
  await prisma.purchase.update({ where: { id, businessId }, data: { deletedAt } });
  return { id, deletedAt: deletedAt.toISOString() };
};

/** Undo a delete. Its shipment must not be deleted, or its costs would silently change. */
const restore = async (businessId: string, id: string): Promise<IPurchaseView> => {
  const purchase = await findOwnedOrThrow(prisma, businessId, id, { includeDeleted: true });
  if (purchase.deletedAt) {
    if (purchase.shipmentId) {
      const shipment = await prisma.shipment.findFirst({
        where: { id: purchase.shipmentId, businessId },
        select: { code: true, deletedAt: true },
      });
      if (shipment?.deletedAt) {
        throw AppError.conflict(`Restore shipment ${shipment.code} first`);
      }
    }
    await prisma.purchase.update({ where: { id, businessId }, data: { deletedAt: null } });
  }
  return getById(businessId, id);
};

export const PurchaseService = { list, getById, create, update, remove, restore };
