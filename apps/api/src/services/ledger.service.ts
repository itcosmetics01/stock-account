import { computeLedger, type ILedger, type ILedgerInput } from "@stock-sales/shared";
import { prisma } from "../lib/prisma.js";
import { decimalToNumber, decimalToNumberOrNull, fromDbDate } from "../utils/dbValues.js";

export interface IBusinessLedger {
  business: { id: string; name: string; eurToBdt: number; lowStockThreshold: number };
  /** The engine's input: the business's non-deleted records as plain values. */
  input: ILedgerInput;
  /** Landed costs, product stats and sale figures, keyed by id. */
  computed: ILedger;
}

/**
 * Loads one business's records and runs the costing engine (packages/shared) over them.
 * Every derived number in the API (stock, landed cost, profit) comes from here.
 *
 * Volumes are small (hundreds to a few thousand rows), so this reads everything on each call.
 * DECISIONS.md notes when to move to SQL aggregates.
 */
const load = async (businessId: string): Promise<IBusinessLedger> => {
  const active = { businessId, deletedAt: null };

  const [business, products, shipments, purchases, sales, adjustments, expenses] =
    await Promise.all([
      prisma.business.findUniqueOrThrow({ where: { id: businessId } }),
      prisma.product.findMany({
        where: { businessId },
        select: { id: true, sellPriceBdtPoisha: true },
      }),
      prisma.shipment.findMany({
        where: active,
        select: {
          id: true,
          sentOn: true,
          shippingEurCents: true,
          customsBdtPoisha: true,
          eurToBdt: true,
        },
      }),
      prisma.purchase.findMany({
        where: active,
        select: {
          id: true,
          productId: true,
          shipmentId: true,
          quantity: true,
          unitPriceEurCents: true,
          eurToBdt: true,
          purchasedOn: true,
        },
      }),
      prisma.sale.findMany({
        where: active,
        select: {
          id: true,
          productId: true,
          quantity: true,
          unitPriceBdtPoisha: true,
          paymentStatus: true,
          deliveryStatus: true,
          soldOn: true,
        },
      }),
      prisma.stockAdjustment.findMany({
        where: active,
        select: { id: true, productId: true, delta: true, adjustedOn: true },
      }),
      prisma.expense.findMany({
        where: active,
        select: { id: true, amountMinor: true, currency: true, eurToBdt: true, spentOn: true },
      }),
    ]);

  const input: ILedgerInput = {
    products,
    shipments: shipments.map((shipment) => ({
      ...shipment,
      sentOn: fromDbDate(shipment.sentOn),
      eurToBdt: decimalToNumber(shipment.eurToBdt),
    })),
    purchases: purchases.map((purchase) => ({
      ...purchase,
      purchasedOn: fromDbDate(purchase.purchasedOn),
      eurToBdt: decimalToNumber(purchase.eurToBdt),
    })),
    sales: sales.map((sale) => ({ ...sale, soldOn: fromDbDate(sale.soldOn) })),
    adjustments: adjustments.map((adjustment) => ({
      ...adjustment,
      adjustedOn: fromDbDate(adjustment.adjustedOn),
    })),
    expenses: expenses.map((expense) => ({
      ...expense,
      spentOn: fromDbDate(expense.spentOn),
      eurToBdt: decimalToNumberOrNull(expense.eurToBdt),
    })),
    lowStockThreshold: business.lowStockThreshold,
  };

  return {
    business: {
      id: business.id,
      name: business.name,
      eurToBdt: decimalToNumber(business.eurToBdt),
      lowStockThreshold: business.lowStockThreshold,
    },
    input,
    computed: computeLedger(input),
  };
};

export const LedgerService = { load };
