import { type ICursorMeta, toMinorUnits } from "@stock-sales/shared";
import { AppError } from "../../errors/AppError.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { type IDbClient, prisma } from "../../lib/prisma.js";
import { LedgerService } from "../../services/ledger.service.js";
import { dateRangeFilter, searchTerm, toDbDate } from "../../utils/dbValues.js";
import { cursorArgs, toPage } from "../../utils/pagination.js";
import { ProductService } from "../product/product.service.js";
import type {
  ICreateSaleInput,
  IDeletedView,
  ISaleListQuery,
  ISaleRow,
  ISaleView,
  IUpdateSaleInput,
  IUpdateSaleStatusInput,
} from "./sale.interface.js";
import { toSaleView } from "./sale.mapper.js";

const include = { product: { select: { name: true } } } satisfies Prisma.SaleInclude;

/** A sale of this business with its product name, or 404. */
const findOwnedOrThrow = async (
  db: IDbClient,
  businessId: string,
  id: string,
  { includeDeleted = false } = {},
): Promise<ISaleRow> => {
  const sale = await db.sale.findFirst({
    where: { id, businessId, ...(!includeDeleted && { deletedAt: null }) },
    include,
  });
  if (!sale) throw AppError.notFound("Sale");
  return sale;
};

/* --------------------------------- queries --------------------------------- */

const list = async (
  businessId: string,
  query: ISaleListQuery,
): Promise<{ items: ISaleView[]; meta: ICursorMeta }> => {
  const q = searchTerm(query.q);
  const where: Prisma.SaleWhereInput = {
    businessId,
    deletedAt: null,
    soldOn: dateRangeFilter(query),
    ...(query.productId && { productId: query.productId }),
    ...(query.filter === "unpaid" && {
      paymentStatus: "PENDING",
      deliveryStatus: { not: "RETURNED" },
    }),
    ...(query.filter === "to_deliver" && { deliveryStatus: "PENDING" }),
    ...(q !== undefined && {
      OR: [
        { customerName: { contains: q, mode: "insensitive" } },
        { customerPhone: { contains: q } },
        { product: { name: { contains: q, mode: "insensitive" } } },
      ],
    }),
  };

  const [rows, ledger] = await Promise.all([
    prisma.sale.findMany({
      where,
      include,
      orderBy: [{ soldOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      ...cursorArgs(query),
    }),
    LedgerService.load(businessId),
  ]);

  const page = toPage(rows, query.limit);
  return {
    items: page.rows.map((row) => toSaleView(row, ledger.computed.sales.get(row.id))),
    meta: page.meta,
  };
};

const getById = async (businessId: string, id: string): Promise<ISaleView> => {
  const [sale, ledger] = await Promise.all([
    findOwnedOrThrow(prisma, businessId, id),
    LedgerService.load(businessId),
  ]);
  return toSaleView(sale, ledger.computed.sales.get(sale.id));
};

/* --------------------------------- commands -------------------------------- */

/**
 * Records a sale. Selling more than is in stock is allowed (the form warns): stock can be
 * entered late. With `newProduct`, the product is created in the same transaction.
 */
const create = async (businessId: string, input: ICreateSaleInput): Promise<ISaleView> => {
  const saleId = await prisma.$transaction(async (tx) => {
    const productId = await ProductService.resolveProductId(tx, businessId, input);
    const sale = await tx.sale.create({
      data: {
        businessId,
        productId,
        quantity: input.quantity,
        unitPriceBdtPoisha: toMinorUnits(input.unitPriceBdt),
        customerName: input.customerName ?? null,
        customerPhone: input.customerPhone ?? null,
        paymentStatus: input.paymentStatus,
        paymentMethod: input.paymentMethod ?? null,
        deliveryStatus: input.deliveryStatus,
        soldOn: toDbDate(input.soldOn),
        notes: input.notes ?? null,
      },
    });
    return sale.id;
  });
  return getById(businessId, saleId);
};

const update = async (
  businessId: string,
  id: string,
  input: IUpdateSaleInput,
): Promise<ISaleView> => {
  await prisma.$transaction(async (tx) => {
    await findOwnedOrThrow(tx, businessId, id);
    if (input.productId) await ProductService.findOwnedOrThrow(tx, businessId, input.productId);

    await tx.sale.update({
      where: { id, businessId },
      data: {
        productId: input.productId,
        quantity: input.quantity,
        unitPriceBdtPoisha:
          input.unitPriceBdt === undefined ? undefined : toMinorUnits(input.unitPriceBdt),
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        paymentStatus: input.paymentStatus,
        paymentMethod: input.paymentMethod,
        deliveryStatus: input.deliveryStatus,
        soldOn: input.soldOn === undefined ? undefined : toDbDate(input.soldOn),
        notes: input.notes,
      },
    });
  });
  return getById(businessId, id);
};

/** The quick Paid / Delivered / Returned buttons. */
const updateStatus = async (
  businessId: string,
  id: string,
  input: IUpdateSaleStatusInput,
): Promise<ISaleView> => {
  await findOwnedOrThrow(prisma, businessId, id);
  await prisma.sale.update({
    where: { id, businessId },
    data: {
      paymentStatus: input.paymentStatus,
      paymentMethod: input.paymentMethod,
      deliveryStatus: input.deliveryStatus,
    },
  });
  return getById(businessId, id);
};

const remove = async (businessId: string, id: string): Promise<IDeletedView> => {
  await findOwnedOrThrow(prisma, businessId, id);
  const deletedAt = new Date();
  await prisma.sale.update({ where: { id, businessId }, data: { deletedAt } });
  return { id, deletedAt: deletedAt.toISOString() };
};

const restore = async (businessId: string, id: string): Promise<ISaleView> => {
  const sale = await findOwnedOrThrow(prisma, businessId, id, { includeDeleted: true });
  if (sale.deletedAt) {
    await prisma.sale.update({ where: { id, businessId }, data: { deletedAt: null } });
  }
  return getById(businessId, id);
};

export const SaleService = { list, getById, create, update, updateStatus, remove, restore };
