import { type ICursorMeta, STOCK_COUNT_REASON, stockCountDelta } from "@stock-sales/shared";
import { AppError } from "../../errors/AppError.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { LedgerService } from "../../services/ledger.service.js";
import { dateRangeFilter, toDbDate } from "../../utils/dbValues.js";
import { cursorArgs, toPage } from "../../utils/pagination.js";
import { ProductService } from "../product/product.service.js";
import type {
  IAdjustmentListQuery,
  IAdjustmentRow,
  IAdjustmentView,
  ICountItem,
  ICreateAdjustmentInput,
  IDeletedView,
  IStockCountBatchInput,
  IStockCountInput,
  IStockCountResult,
} from "./stock.interface.js";
import { toAdjustmentView } from "./stock.mapper.js";

const include = { product: { select: { name: true } } } satisfies Prisma.StockAdjustmentInclude;

const findOwnedOrThrow = async (
  businessId: string,
  id: string,
  { includeDeleted = false } = {},
): Promise<IAdjustmentRow> => {
  const adjustment = await prisma.stockAdjustment.findFirst({
    where: { id, businessId, ...(!includeDeleted && { deletedAt: null }) },
    include,
  });
  if (!adjustment) throw AppError.notFound("Adjustment");
  return adjustment;
};

/**
 * Rule 7: for each counted product, store `counted − in stock` as a "Stock count" adjustment.
 * Products whose count matches get no adjustment. All adjustments are created in one transaction.
 */
const recordCounts = async (
  businessId: string,
  items: readonly ICountItem[],
  adjustedOn: string | undefined,
): Promise<IStockCountResult[]> => {
  const ledger = await LedgerService.load(businessId);
  const plans = items.map(({ productId, counted }) => {
    const previousInStock = ledger.computed.products.get(productId)?.inStock ?? 0;
    return {
      productId,
      counted,
      previousInStock,
      delta: stockCountDelta(counted, previousInStock),
    };
  });

  const adjustments = await prisma.$transaction(
    plans
      .filter((plan) => plan.delta !== 0)
      .map((plan) =>
        prisma.stockAdjustment.create({
          data: {
            businessId,
            productId: plan.productId,
            delta: plan.delta,
            reason: STOCK_COUNT_REASON,
            adjustedOn: toDbDate(adjustedOn),
          },
          include,
        }),
      ),
  );

  const byProduct = new Map(adjustments.map((adjustment) => [adjustment.productId, adjustment]));
  return plans.map((plan) => {
    const adjustment = byProduct.get(plan.productId);
    return { ...plan, adjustment: adjustment ? toAdjustmentView(adjustment) : null };
  });
};

const count = async (businessId: string, input: IStockCountInput): Promise<IStockCountResult> => {
  await ProductService.findOwnedOrThrow(prisma, businessId, input.productId);
  const [result] = await recordCounts(businessId, [input], input.adjustedOn);
  if (!result) throw new Error("recordCounts returned no result for a single count");
  return result;
};

/** Stocktake mode: apply many counts in one request. */
const countBatch = async (
  businessId: string,
  input: IStockCountBatchInput,
): Promise<IStockCountResult[]> => {
  const productIds = input.items.map((item) => item.productId);
  const owned = await prisma.product.count({ where: { businessId, id: { in: productIds } } });
  if (owned !== productIds.length) throw AppError.notFound("Product");
  return recordCounts(businessId, input.items, input.adjustedOn);
};

const listAdjustments = async (
  businessId: string,
  query: IAdjustmentListQuery,
): Promise<{ items: IAdjustmentView[]; meta: ICursorMeta }> => {
  const rows = await prisma.stockAdjustment.findMany({
    where: {
      businessId,
      deletedAt: null,
      adjustedOn: dateRangeFilter(query),
      ...(query.productId && { productId: query.productId }),
    },
    include,
    orderBy: [{ adjustedOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    ...cursorArgs(query),
  });
  const page = toPage(rows, query.limit);
  return { items: page.rows.map(toAdjustmentView), meta: page.meta };
};

/** A manual correction (damaged, gift, lost...). */
const createAdjustment = async (
  businessId: string,
  input: ICreateAdjustmentInput,
): Promise<IAdjustmentView> => {
  await ProductService.findOwnedOrThrow(prisma, businessId, input.productId);
  const adjustment = await prisma.stockAdjustment.create({
    data: {
      businessId,
      productId: input.productId,
      delta: input.delta,
      reason: input.reason,
      adjustedOn: toDbDate(input.adjustedOn),
    },
    include,
  });
  return toAdjustmentView(adjustment);
};

const removeAdjustment = async (businessId: string, id: string): Promise<IDeletedView> => {
  await findOwnedOrThrow(businessId, id);
  const deletedAt = new Date();
  await prisma.stockAdjustment.update({ where: { id, businessId }, data: { deletedAt } });
  return { id, deletedAt: deletedAt.toISOString() };
};

const restoreAdjustment = async (businessId: string, id: string): Promise<IAdjustmentView> => {
  const adjustment = await findOwnedOrThrow(businessId, id, { includeDeleted: true });
  if (!adjustment.deletedAt) return toAdjustmentView(adjustment);
  const restored = await prisma.stockAdjustment.update({
    where: { id, businessId },
    data: { deletedAt: null },
    include,
  });
  return toAdjustmentView(restored);
};

export const StockService = {
  count,
  countBatch,
  listAdjustments,
  createAdjustment,
  removeAdjustment,
  restoreAdjustment,
};
