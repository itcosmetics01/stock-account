/**
 * The costing engine: pure functions that turn plain records into stock, landed cost and profit.
 *
 * Units
 * - EUR amounts are integer cents, BDT amounts are poisha (৳1 = 100 poisha).
 * - Rates are taka per €1. Handy property: cents × (taka per €) = poisha, so converting a euro
 *   amount to taka needs no extra factor.
 * - Every output amount is an unrounded float in poisha. Round only for display or at the API edge.
 *
 * Soft-deleted records (`deletedAt` set) are ignored everywhere.
 */
import { isInPeriod, type IPeriod } from "./dates.js";
import type { ICurrency, IDeliveryStatus, IPaymentStatus } from "./enums.js";

/* ---------------------------------- inputs ---------------------------------- */

interface ISoftDeletable {
  deletedAt?: Date | string | null;
}

export interface ICostingProduct {
  id: string;
  sellPriceBdtPoisha: number | null;
}

export interface ICostingShipment extends ISoftDeletable {
  id: string;
  sentOn: string;
  shippingEurCents: number;
  customsBdtPoisha: number;
  eurToBdt: number;
}

export interface ICostingPurchase extends ISoftDeletable {
  id: string;
  productId: string;
  shipmentId: string | null;
  quantity: number;
  /** `null` while the price is not known yet. */
  unitPriceEurCents: number | null;
  eurToBdt: number;
  purchasedOn: string;
}

export interface ICostingSale extends ISoftDeletable {
  id: string;
  productId: string;
  quantity: number;
  unitPriceBdtPoisha: number;
  paymentStatus: IPaymentStatus;
  deliveryStatus: IDeliveryStatus;
  soldOn: string;
}

export interface ICostingAdjustment extends ISoftDeletable {
  id: string;
  productId: string;
  delta: number;
  adjustedOn: string;
}

export interface ICostingExpense extends ISoftDeletable {
  id: string;
  /** Cents when the currency is EUR, poisha when it is BDT. */
  amountMinor: number;
  currency: ICurrency;
  /** Required when the currency is EUR. */
  eurToBdt: number | null;
  spentOn: string;
}

/** Everything the engine needs about one business. */
export interface ILedgerInput {
  products: readonly ICostingProduct[];
  shipments: readonly ICostingShipment[];
  purchases: readonly ICostingPurchase[];
  sales: readonly ICostingSale[];
  adjustments: readonly ICostingAdjustment[];
  expenses: readonly ICostingExpense[];
  lowStockThreshold: number;
}

/* ---------------------------------- outputs --------------------------------- */

export interface IShipmentAllocation {
  shipmentId: string;
  /** Σ quantity × unit price of the shipment's priced purchases. */
  goodsEurCents: number;
  /** Shipping € per €1 of goods. 0 when the shipment has no priced goods. */
  shippingShare: number;
  /** Customs ৳ per €1 of goods. 0 when the shipment has no priced goods. */
  customsPerEurBdt: number;
  /** Σ quantity of all the shipment's purchases, priced or not. */
  itemCount: number;
  unpricedItemCount: number;
}

export interface IPurchaseCosting {
  purchaseId: string;
  /** Landed cost of one item (goods + shipping + customs) in poisha. `null` = price unknown. */
  landedUnitCostBdtPoisha: number | null;
  landedTotalBdtPoisha: number | null;
}

export type IStockStatus = "in_stock" | "low" | "out";

export interface IProductStats {
  productId: string;
  purchased: number;
  /** Sold and not returned. */
  sold: number;
  returned: number;
  /** Σ stock adjustment deltas (counts, damage, gifts...). */
  adjusted: number;
  inStock: number;
  /** Items bought without a price: they don't count towards the average cost. */
  unpricedQuantity: number;
  /** Weighted average landed cost per item. `null` when no purchase has a price. */
  avgCostBdtPoisha: number | null;
  /** max(inStock, 0) × average cost. `null` when there is stock but no known cost. */
  stockValueBdtPoisha: number | null;
  /** Selling price − average cost. `null` when either is unknown. */
  marginBdtPoisha: number | null;
  stockStatus: IStockStatus;
}

export interface ISaleFigures {
  saleId: string;
  isReturned: boolean;
  revenueBdtPoisha: number;
  /** `null` when the product's cost is unknown. */
  cogsBdtPoisha: number | null;
  /** `null` when the product's cost is unknown. */
  profitBdtPoisha: number | null;
}

export interface ILedger {
  shipments: ReadonlyMap<string, IShipmentAllocation>;
  purchases: ReadonlyMap<string, IPurchaseCosting>;
  products: ReadonlyMap<string, IProductStats>;
  sales: ReadonlyMap<string, ISaleFigures>;
}

export interface ICashSpent {
  /** Goods bought in the period, at each purchase's rate. */
  goodsBdtPoisha: number;
  /** Shipping of shipments sent in the period, at each shipment's rate. */
  shippingBdtPoisha: number;
  customsBdtPoisha: number;
  expensesBdtPoisha: number;
  totalBdtPoisha: number;
}

export interface IPeriodSummary {
  /** Sales in the period that were not returned. */
  revenueBdtPoisha: number;
  /** Cost of the sales whose cost is known. */
  cogsBdtPoisha: number;
  /** Profit of the sales whose cost is known. */
  grossProfitBdtPoisha: number;
  expensesBdtPoisha: number;
  /** Gross profit − expenses. */
  netProfitBdtPoisha: number;
  salesCount: number;
  itemsSold: number;
  /** Sales in the period whose profit can't be computed because the product has no cost yet. */
  salesMissingCost: number;
  revenueMissingCostBdtPoisha: number;
  /** All sales not yet paid (and not returned), whatever their date. */
  unpaidBdtPoisha: number;
  unpaidCount: number;
  /** All sales not yet delivered, whatever their date. */
  toDeliverCount: number;
  /** Items in stock now. */
  itemsInStock: number;
  /** Value of the stock now, for products whose cost is known. */
  stockValueBdtPoisha: number;
  /** Products with stock now but no known cost. */
  productsMissingCost: number;
  cashSpent: ICashSpent;
}

/* --------------------------------- helpers ---------------------------------- */

export const isActive = (record: ISoftDeletable): boolean => record.deletedAt == null;

const groupBy = <T>(items: readonly T[], keyOf: (item: T) => string | null): Map<string, T[]> => {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    if (key === null) continue;
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
};

/* ------------------------------ building blocks ----------------------------- */

/** Rule 1: spread a shipment's shipping and customs over its goods, by value. */
export const allocateShipment = (
  shipment: ICostingShipment,
  purchases: readonly ICostingPurchase[],
): IShipmentAllocation => {
  let goodsEurCents = 0;
  let itemCount = 0;
  let unpricedItemCount = 0;

  for (const purchase of purchases) {
    if (!isActive(purchase) || purchase.shipmentId !== shipment.id) continue;
    itemCount += purchase.quantity;
    if (purchase.unitPriceEurCents === null) unpricedItemCount += purchase.quantity;
    else goodsEurCents += purchase.quantity * purchase.unitPriceEurCents;
  }

  const hasGoods = goodsEurCents > 0;
  return {
    shipmentId: shipment.id,
    goodsEurCents,
    shippingShare: hasGoods ? shipment.shippingEurCents / goodsEurCents : 0,
    // poisha ÷ cents is numerically taka ÷ euros, so this is "taka of customs per €1 of goods".
    customsPerEurBdt: hasGoods ? shipment.customsBdtPoisha / goodsEurCents : 0,
    itemCount,
    unpricedItemCount,
  };
};

/** Customs per €100 of goods, in poisha (for the shipment screen). */
export const customsPer100EurBdtPoisha = (allocation: IShipmentAllocation): number =>
  allocation.customsPerEurBdt * 100 * 100;

/**
 * Rule 2: landed cost of one item, in poisha.
 * `unitEur × purchaseRate + unitEur × shippingShare × shipmentRate + unitEur × customsPerEur`.
 * Without a shipment it is just the goods at the purchase rate. Without a price it is unknown.
 */
export const landedUnitCost = (
  purchase: ICostingPurchase,
  shipment?: ICostingShipment,
  allocation?: IShipmentAllocation,
): number | null => {
  const unitEurCents = purchase.unitPriceEurCents;
  if (unitEurCents === null) return null;

  const goods = unitEurCents * purchase.eurToBdt;
  if (!shipment || !allocation) return goods;

  const shipping = unitEurCents * allocation.shippingShare * shipment.eurToBdt;
  const customs = unitEurCents * allocation.customsPerEurBdt;
  return goods + shipping + customs;
};

export const stockStatusOf = (inStock: number, lowStockThreshold: number): IStockStatus => {
  if (inStock <= 0) return "out";
  if (inStock <= lowStockThreshold) return "low";
  return "in_stock";
};

/**
 * Rule 3: stock and weighted average cost of one product.
 * Pass the product's records (other products' records are skipped) and the purchase costings.
 */
export const computeProductStats = (
  product: ICostingProduct,
  records: {
    purchases: readonly ICostingPurchase[];
    sales: readonly ICostingSale[];
    adjustments: readonly ICostingAdjustment[];
  },
  purchaseCosts: ReadonlyMap<string, IPurchaseCosting>,
  lowStockThreshold: number,
): IProductStats => {
  const ownsActive = (record: ISoftDeletable & { productId: string }): boolean =>
    isActive(record) && record.productId === product.id;

  let purchased = 0;
  let pricedQuantity = 0;
  let pricedCost = 0;
  for (const purchase of records.purchases) {
    if (!ownsActive(purchase)) continue;
    purchased += purchase.quantity;
    const unitCost = purchaseCosts.get(purchase.id)?.landedUnitCostBdtPoisha ?? null;
    if (unitCost === null) continue;
    pricedQuantity += purchase.quantity;
    pricedCost += unitCost * purchase.quantity;
  }

  let sold = 0;
  let returned = 0;
  for (const sale of records.sales) {
    if (!ownsActive(sale)) continue;
    if (sale.deliveryStatus === "RETURNED") returned += sale.quantity;
    else sold += sale.quantity;
  }

  let adjusted = 0;
  for (const adjustment of records.adjustments) {
    if (ownsActive(adjustment)) adjusted += adjustment.delta;
  }

  const inStock = purchased - sold + adjusted;
  const avgCost = pricedQuantity > 0 ? pricedCost / pricedQuantity : null;

  let stockValue: number | null;
  if (inStock <= 0) stockValue = 0;
  else stockValue = avgCost === null ? null : inStock * avgCost;

  return {
    productId: product.id,
    purchased,
    sold,
    returned,
    adjusted,
    inStock,
    unpricedQuantity: purchased - pricedQuantity,
    avgCostBdtPoisha: avgCost,
    stockValueBdtPoisha: stockValue,
    marginBdtPoisha:
      avgCost === null || product.sellPriceBdtPoisha === null
        ? null
        : product.sellPriceBdtPoisha - avgCost,
    stockStatus: stockStatusOf(inStock, lowStockThreshold),
  };
};

/** Rule 4: revenue, cost and profit of one sale. A returned sale counts as 0. */
export const computeSaleFigures = (
  sale: ICostingSale,
  avgCostBdtPoisha: number | null,
): ISaleFigures => {
  if (sale.deliveryStatus === "RETURNED") {
    return {
      saleId: sale.id,
      isReturned: true,
      revenueBdtPoisha: 0,
      cogsBdtPoisha: 0,
      profitBdtPoisha: 0,
    };
  }

  const revenue = sale.quantity * sale.unitPriceBdtPoisha;
  if (avgCostBdtPoisha === null) {
    return {
      saleId: sale.id,
      isReturned: false,
      revenueBdtPoisha: revenue,
      cogsBdtPoisha: null,
      profitBdtPoisha: null,
    };
  }

  const cogs = sale.quantity * avgCostBdtPoisha;
  return {
    saleId: sale.id,
    isReturned: false,
    revenueBdtPoisha: revenue,
    cogsBdtPoisha: cogs,
    profitBdtPoisha: revenue - cogs,
  };
};

/** Rule 5: an expense in poisha. */
export const expenseInBdtPoisha = (expense: ICostingExpense): number => {
  if (expense.currency === "BDT") return expense.amountMinor;
  if (expense.eurToBdt === null) {
    throw new Error(`Expense ${expense.id} is in EUR but has no exchange rate`);
  }
  return expense.amountMinor * expense.eurToBdt;
};

/** Rule 7: the adjustment a stock count needs. 0 means nothing to record. */
export const stockCountDelta = (counted: number, inStock: number): number => counted - inStock;

/* --------------------------------- the ledger -------------------------------- */

/** Runs rules 1–4 over a whole business. */
export const computeLedger = (input: ILedgerInput): ILedger => {
  const shipments = input.shipments.filter(isActive);
  const purchases = input.purchases.filter(isActive);
  const sales = input.sales.filter(isActive);
  const adjustments = input.adjustments.filter(isActive);

  const shipmentById = new Map(shipments.map((shipment) => [shipment.id, shipment]));
  const purchasesByShipment = groupBy(purchases, (purchase) => purchase.shipmentId);

  const allocations = new Map<string, IShipmentAllocation>();
  for (const shipment of shipments) {
    allocations.set(
      shipment.id,
      allocateShipment(shipment, purchasesByShipment.get(shipment.id) ?? []),
    );
  }

  const purchaseCosts = new Map<string, IPurchaseCosting>();
  for (const purchase of purchases) {
    const shipment =
      purchase.shipmentId === null ? undefined : shipmentById.get(purchase.shipmentId);
    const unitCost = landedUnitCost(
      purchase,
      shipment,
      shipment ? allocations.get(shipment.id) : undefined,
    );
    purchaseCosts.set(purchase.id, {
      purchaseId: purchase.id,
      landedUnitCostBdtPoisha: unitCost,
      landedTotalBdtPoisha: unitCost === null ? null : unitCost * purchase.quantity,
    });
  }

  const purchasesByProduct = groupBy(purchases, (purchase) => purchase.productId);
  const salesByProduct = groupBy(sales, (sale) => sale.productId);
  const adjustmentsByProduct = groupBy(adjustments, (adjustment) => adjustment.productId);

  const products = new Map<string, IProductStats>();
  for (const product of input.products) {
    products.set(
      product.id,
      computeProductStats(
        product,
        {
          purchases: purchasesByProduct.get(product.id) ?? [],
          sales: salesByProduct.get(product.id) ?? [],
          adjustments: adjustmentsByProduct.get(product.id) ?? [],
        },
        purchaseCosts,
        input.lowStockThreshold,
      ),
    );
  }

  const saleFigures = new Map<string, ISaleFigures>();
  for (const sale of sales) {
    const avgCost = products.get(sale.productId)?.avgCostBdtPoisha ?? null;
    saleFigures.set(sale.id, computeSaleFigures(sale, avgCost));
  }

  return { shipments: allocations, purchases: purchaseCosts, products, sales: saleFigures };
};

/* --------------------------------- the summary ------------------------------- */

/**
 * Rule 6: the dashboard figures for a period.
 * Revenue, profit, expenses and cash spent use the period. Unpaid, to deliver and stock are "now".
 */
export const summarizePeriod = (
  input: ILedgerInput,
  period: IPeriod,
  ledger: ILedger = computeLedger(input),
): IPeriodSummary => {
  let revenue = 0;
  let cogs = 0;
  let grossProfit = 0;
  let salesCount = 0;
  let itemsSold = 0;
  let salesMissingCost = 0;
  let revenueMissingCost = 0;
  let unpaid = 0;
  let unpaidCount = 0;
  let toDeliverCount = 0;

  for (const sale of input.sales) {
    if (!isActive(sale)) continue;
    const figures = ledger.sales.get(sale.id);
    if (!figures) continue;

    if (sale.deliveryStatus === "PENDING") toDeliverCount += 1;
    if (!figures.isReturned && sale.paymentStatus === "PENDING") {
      unpaid += figures.revenueBdtPoisha;
      unpaidCount += 1;
    }

    if (figures.isReturned || !isInPeriod(sale.soldOn, period)) continue;
    salesCount += 1;
    itemsSold += sale.quantity;
    revenue += figures.revenueBdtPoisha;
    if (figures.profitBdtPoisha === null || figures.cogsBdtPoisha === null) {
      salesMissingCost += 1;
      revenueMissingCost += figures.revenueBdtPoisha;
    } else {
      cogs += figures.cogsBdtPoisha;
      grossProfit += figures.profitBdtPoisha;
    }
  }

  let expenses = 0;
  for (const expense of input.expenses) {
    if (isActive(expense) && isInPeriod(expense.spentOn, period)) {
      expenses += expenseInBdtPoisha(expense);
    }
  }

  let goods = 0;
  for (const purchase of input.purchases) {
    if (!isActive(purchase) || purchase.unitPriceEurCents === null) continue;
    if (!isInPeriod(purchase.purchasedOn, period)) continue;
    goods += purchase.quantity * purchase.unitPriceEurCents * purchase.eurToBdt;
  }

  let shipping = 0;
  let customs = 0;
  for (const shipment of input.shipments) {
    if (!isActive(shipment) || !isInPeriod(shipment.sentOn, period)) continue;
    shipping += shipment.shippingEurCents * shipment.eurToBdt;
    customs += shipment.customsBdtPoisha;
  }

  let itemsInStock = 0;
  let stockValue = 0;
  let productsMissingCost = 0;
  for (const stats of ledger.products.values()) {
    if (stats.inStock <= 0) continue;
    itemsInStock += stats.inStock;
    if (stats.stockValueBdtPoisha === null) productsMissingCost += 1;
    else stockValue += stats.stockValueBdtPoisha;
  }

  return {
    revenueBdtPoisha: revenue,
    cogsBdtPoisha: cogs,
    grossProfitBdtPoisha: grossProfit,
    expensesBdtPoisha: expenses,
    netProfitBdtPoisha: grossProfit - expenses,
    salesCount,
    itemsSold,
    salesMissingCost,
    revenueMissingCostBdtPoisha: revenueMissingCost,
    unpaidBdtPoisha: unpaid,
    unpaidCount,
    toDeliverCount,
    itemsInStock,
    stockValueBdtPoisha: stockValue,
    productsMissingCost,
    cashSpent: {
      goodsBdtPoisha: goods,
      shippingBdtPoisha: shipping,
      customsBdtPoisha: customs,
      expensesBdtPoisha: expenses,
      totalBdtPoisha: goods + shipping + customs + expenses,
    },
  };
};
