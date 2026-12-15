import type { IProductFilter, IProductStats } from "@stock-sales/shared";
import { AppError } from "../../errors/AppError.js";
import type { Prisma, Product } from "../../generated/prisma/client.js";
import { type IDbClient, prisma } from "../../lib/prisma.js";
import { LedgerService } from "../../services/ledger.service.js";
import { searchTerm, toMinorOrNull, toMinorPatch } from "../../utils/dbValues.js";
import type {
  ICreateProductInput,
  INewProductInput,
  IProductChoice,
  IProductDetailView,
  IProductHistoryEvent,
  IProductListQuery,
  IProductView,
  IUpdateProductInput,
} from "./product.interface.js";
import {
  adjustmentToHistoryEvent,
  purchaseToHistoryEvent,
  saleToHistoryEvent,
  toProductView,
} from "./product.mapper.js";

const HISTORY_LIMIT = 20;

/* ------------------------------ shared helpers ------------------------------ */

/** A product of this business, or 404 (also when it belongs to another business). */
const findOwnedOrThrow = async (
  db: IDbClient,
  businessId: string,
  id: string,
): Promise<Product> => {
  const product = await db.product.findFirst({ where: { id, businessId } });
  if (!product) throw AppError.notFound("Product");
  return product;
};

/** Product names are unique per business, ignoring case. */
const assertNameAvailable = async (
  db: IDbClient,
  businessId: string,
  name: string,
  exceptId?: string,
): Promise<void> => {
  const clash = await db.product.findFirst({
    where: {
      businessId,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId !== undefined && { NOT: { id: exceptId } }),
    },
    select: { name: true },
  });
  if (clash) throw AppError.conflict(`You already have a product called "${clash.name}"`);
};

const assertBarcodeAvailable = async (
  db: IDbClient,
  businessId: string,
  barcode: string | null | undefined,
  exceptId?: string,
): Promise<void> => {
  if (!barcode) return;
  const clash = await db.product.findFirst({
    where: { businessId, barcode, ...(exceptId !== undefined && { NOT: { id: exceptId } }) },
    select: { name: true },
  });
  if (clash) throw AppError.conflict(`"${clash.name}" already has this barcode`);
};

/** Creates a product. Runs inside the caller's transaction when given `tx`. */
const createWithTx = async (
  db: IDbClient,
  businessId: string,
  input: INewProductInput & { notes?: string | null | undefined },
): Promise<Product> => {
  await assertNameAvailable(db, businessId, input.name);
  await assertBarcodeAvailable(db, businessId, input.barcode);
  return db.product.create({
    data: {
      businessId,
      name: input.name,
      barcode: input.barcode ?? null,
      category: input.category ?? null,
      sellPriceBdtPoisha: toMinorOrNull(input.sellPriceBdt),
      notes: input.notes ?? null,
    },
  });
};

/** For purchases and sales: the chosen product's id, creating it first for `newProduct`. */
const resolveProductId = async (
  db: IDbClient,
  businessId: string,
  choice: IProductChoice,
): Promise<string> => {
  if (choice.newProduct) return (await createWithTx(db, businessId, choice.newProduct)).id;
  if (choice.productId) return (await findOwnedOrThrow(db, businessId, choice.productId)).id;
  throw AppError.badRequest("Pick a product or add a new one", {
    productId: "Pick a product or add a new one",
  });
};

const matchesFilter = (stats: IProductStats | undefined, filter: IProductFilter): boolean => {
  const status = stats?.stockStatus ?? "out";
  switch (filter) {
    case "all":
      return true;
    case "low":
      return status === "low";
    case "out":
      return status === "out";
    case "low_or_out":
      return status !== "in_stock";
  }
};

const loadHistory = async (
  businessId: string,
  productId: string,
): Promise<IProductHistoryEvent[]> => {
  const where = { businessId, productId, deletedAt: null };
  const [purchases, sales, adjustments] = await Promise.all([
    prisma.purchase.findMany({
      where,
      include: { shipment: { select: { code: true } } },
      orderBy: [{ purchasedOn: "desc" }, { createdAt: "desc" }],
      take: HISTORY_LIMIT,
    }),
    prisma.sale.findMany({
      where,
      orderBy: [{ soldOn: "desc" }, { createdAt: "desc" }],
      take: HISTORY_LIMIT,
    }),
    prisma.stockAdjustment.findMany({
      where,
      orderBy: [{ adjustedOn: "desc" }, { createdAt: "desc" }],
      take: HISTORY_LIMIT,
    }),
  ]);

  return [
    ...purchases.map(purchaseToHistoryEvent),
    ...sales.map(saleToHistoryEvent),
    ...adjustments.map(adjustmentToHistoryEvent),
  ]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, HISTORY_LIMIT);
};

/** One product with its computed stats. */
const toView = async (businessId: string, product: Product): Promise<IProductView> => {
  const ledger = await LedgerService.load(businessId);
  return toProductView(product, ledger.computed.products.get(product.id));
};

/* --------------------------------- queries --------------------------------- */

const list = async (businessId: string, query: IProductListQuery): Promise<IProductView[]> => {
  const q = searchTerm(query.q);
  const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });
  const where: Prisma.ProductWhereInput = {
    businessId,
    ...(!query.includeArchived && { archivedAt: null }),
    ...(q !== undefined && {
      OR: [{ name: contains(q) }, { barcode: contains(q) }, { category: contains(q) }],
    }),
  };

  const [products, ledger] = await Promise.all([
    prisma.product.findMany({ where, orderBy: { name: "asc" } }),
    LedgerService.load(businessId),
  ]);

  return products
    .filter((product) => matchesFilter(ledger.computed.products.get(product.id), query.filter))
    .map((product) => toProductView(product, ledger.computed.products.get(product.id)));
};

const getDetail = async (businessId: string, product: Product): Promise<IProductDetailView> => {
  const [view, history] = await Promise.all([
    toView(businessId, product),
    loadHistory(businessId, product.id),
  ]);
  return { ...view, history };
};

const getById = async (businessId: string, id: string): Promise<IProductDetailView> =>
  getDetail(businessId, await findOwnedOrThrow(prisma, businessId, id));

/** For the scanner: 404 means "unknown barcode, offer to create the product". */
const getByBarcode = async (businessId: string, code: string): Promise<IProductDetailView> => {
  const product = await prisma.product.findFirst({ where: { businessId, barcode: code } });
  if (!product) throw AppError.notFound("Product");
  return getDetail(businessId, product);
};

/* --------------------------------- commands -------------------------------- */

const create = async (businessId: string, input: ICreateProductInput): Promise<IProductView> => {
  const product = await prisma.$transaction((tx) => createWithTx(tx, businessId, input));
  return toView(businessId, product);
};

const update = async (
  businessId: string,
  id: string,
  input: IUpdateProductInput,
): Promise<IProductView> => {
  const product = await prisma.$transaction(async (tx) => {
    const existing = await findOwnedOrThrow(tx, businessId, id);
    if (input.name !== undefined) await assertNameAvailable(tx, businessId, input.name, id);
    await assertBarcodeAvailable(tx, businessId, input.barcode, id);

    let archivedAt: Date | null | undefined;
    if (input.archived === true) archivedAt = existing.archivedAt ?? new Date();
    if (input.archived === false) archivedAt = null;

    return tx.product.update({
      where: { id, businessId },
      data: {
        name: input.name,
        barcode: input.barcode,
        category: input.category,
        sellPriceBdtPoisha: toMinorPatch(input.sellPriceBdt),
        notes: input.notes,
        archivedAt,
      },
    });
  });
  return toView(businessId, product);
};

/** Only products without any history can be deleted. Others should be archived. */
const remove = async (businessId: string, id: string): Promise<{ id: string }> => {
  await findOwnedOrThrow(prisma, businessId, id);

  // Soft-deleted records count too: they can still be restored.
  const where = { businessId, productId: id };
  const [purchases, sales, adjustments] = await Promise.all([
    prisma.purchase.count({ where }),
    prisma.sale.count({ where }),
    prisma.stockAdjustment.count({ where }),
  ]);
  if (purchases + sales + adjustments > 0) {
    throw AppError.conflict(
      "This product has purchases, sales or stock counts, so it can't be deleted. Archive it instead.",
    );
  }

  await prisma.product.delete({ where: { id, businessId } });
  return { id };
};

export const ProductService = {
  list,
  getById,
  getByBarcode,
  create,
  update,
  remove,
  // used by other modules
  findOwnedOrThrow,
  createWithTx,
  resolveProductId,
};
