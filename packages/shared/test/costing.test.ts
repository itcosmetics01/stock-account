import { describe, expect, it } from "vitest";
import {
  computeLedger,
  computeProductStats,
  expenseInBdtPoisha,
  stockCountDelta,
  summarizePeriod,
  type ICostingAdjustment,
  type ICostingExpense,
  type ICostingProduct,
  type ICostingPurchase,
  type ICostingSale,
  type ICostingShipment,
  type ILedgerInput,
} from "../src/costing.js";
import { resolvePeriodPreset } from "../src/dates.js";
import { roundTo } from "../src/money.js";

/** Poisha → taka rounded to 2 decimals, the way the acceptance examples are written. */
const taka = (poisha: number | null | undefined): number | null =>
  poisha == null ? null : roundTo(poisha / 100, 2);

const ALL_TIME = resolvePeriodPreset("all_time");
const RATE = 142;

/* ------------------------------- Example A ------------------------------- */

const nutella: ICostingProduct = { id: "nutella", sellPriceBdtPoisha: 150_000 };

const shipmentS1: ICostingShipment = {
  id: "S1",
  sentOn: "2026-12-01",
  shippingEurCents: 2_000, // €20.00
  customsBdtPoisha: 50_000, // ৳500
  eurToBdt: RATE,
};

const nutellaPurchase: ICostingPurchase = {
  id: "purchase-nutella",
  productId: nutella.id,
  shipmentId: shipmentS1.id,
  quantity: 12,
  unitPriceEurCents: 650, // €6.50
  eurToBdt: RATE,
  purchasedOn: "2026-12-01",
};

const nutellaSale: ICostingSale = {
  id: "sale-nutella",
  productId: nutella.id,
  quantity: 4,
  unitPriceBdtPoisha: 150_000, // ৳1,500
  paymentStatus: "PAID",
  deliveryStatus: "DELIVERED",
  soldOn: "2026-12-05",
};

const eurExpense: ICostingExpense = {
  id: "expense-eur",
  amountMinor: 800, // €8
  currency: "EUR",
  eurToBdt: RATE,
  spentOn: "2026-12-06",
};

const exampleA = (overrides: Partial<ILedgerInput> = {}): ILedgerInput => ({
  products: [nutella],
  shipments: [shipmentS1],
  purchases: [nutellaPurchase],
  sales: [nutellaSale],
  adjustments: [],
  expenses: [],
  lowStockThreshold: 2,
  ...overrides,
});

describe("Example A: one shipment, one product", () => {
  it("computes the landed unit cost", () => {
    const ledger = computeLedger(exampleA());
    expect(taka(ledger.purchases.get(nutellaPurchase.id)?.landedUnitCostBdtPoisha)).toBe(1201.33);
  });

  it("computes revenue, COGS and profit of the sale", () => {
    const sale = computeLedger(exampleA()).sales.get(nutellaSale.id);
    expect(taka(sale?.revenueBdtPoisha)).toBe(6000);
    expect(taka(sale?.cogsBdtPoisha)).toBe(4805.33);
    expect(taka(sale?.profitBdtPoisha)).toBe(1194.67);
  });

  it("turns a stock count of 7 into a -1 adjustment", () => {
    const before = computeLedger(exampleA()).products.get(nutella.id);
    expect(before?.inStock).toBe(8);

    const delta = stockCountDelta(7, before?.inStock ?? 0);
    expect(delta).toBe(-1);

    const count: ICostingAdjustment = {
      id: "count",
      productId: nutella.id,
      delta,
      adjustedOn: "2026-12-06",
    };
    const after = computeLedger(exampleA({ adjustments: [count] })).products.get(nutella.id);
    expect(after?.inStock).toBe(7);
    expect(taka(after?.stockValueBdtPoisha)).toBe(8409.33);
  });

  it("converts a euro expense and computes net profit and cash spent", () => {
    expect(expenseInBdtPoisha(eurExpense)).toBe(113_600); // ৳1,136

    const count: ICostingAdjustment = {
      id: "count",
      productId: nutella.id,
      delta: -1,
      adjustedOn: "2026-12-06",
    };
    const summary = summarizePeriod(
      exampleA({ adjustments: [count], expenses: [eurExpense] }),
      ALL_TIME,
    );

    expect(taka(summary.revenueBdtPoisha)).toBe(6000);
    expect(taka(summary.cogsBdtPoisha)).toBe(4805.33);
    expect(taka(summary.grossProfitBdtPoisha)).toBe(1194.67);
    expect(taka(summary.expensesBdtPoisha)).toBe(1136);
    expect(taka(summary.netProfitBdtPoisha)).toBe(58.67);
    // (78 + 20) × 142 + 500 + 1,136
    expect(taka(summary.cashSpent.totalBdtPoisha)).toBe(15_552);
    expect(summary.itemsInStock).toBe(7);
    expect(taka(summary.stockValueBdtPoisha)).toBe(8409.33);
    expect(summary.salesMissingCost).toBe(0);
  });

  it("counts a returned sale as 0 and puts the items back in stock", () => {
    const returned: ICostingSale = { ...nutellaSale, deliveryStatus: "RETURNED" };
    const count: ICostingAdjustment = {
      id: "count",
      productId: nutella.id,
      delta: -1,
      adjustedOn: "2026-12-06",
    };
    const input = exampleA({ sales: [returned], adjustments: [count] });
    const ledger = computeLedger(input);

    const sale = ledger.sales.get(returned.id);
    expect(sale?.revenueBdtPoisha).toBe(0);
    expect(sale?.profitBdtPoisha).toBe(0);
    expect(ledger.products.get(nutella.id)?.inStock).toBe(11);
    expect(summarizePeriod(input, ALL_TIME, ledger).revenueBdtPoisha).toBe(0);
  });
});

/* ------------------------------- Example B ------------------------------- */

describe("Example B: allocation by value", () => {
  const shipment: ICostingShipment = {
    id: "S1",
    sentOn: "2026-12-01",
    shippingEurCents: 8_500, // €85
    customsBdtPoisha: 300_000, // ৳3,000
    eurToBdt: RATE,
  };
  const purchase = (id: string, quantity: number, unitPriceEurCents: number): ICostingPurchase => ({
    id,
    productId: id,
    shipmentId: shipment.id,
    quantity,
    unitPriceEurCents,
    eurToBdt: RATE,
    purchasedOn: "2026-12-01",
  });
  const purchases = [
    purchase("dior", 3, 9_500),
    purchase("nutella", 12, 650),
    purchase("nike", 2, 11_000),
  ];
  const ledger = computeLedger({
    products: purchases.map((p) => ({ id: p.productId, sellPriceBdtPoisha: null })),
    shipments: [shipment],
    purchases,
    sales: [],
    adjustments: [],
    expenses: [],
    lowStockThreshold: 2,
  });

  it("computes the goods value and the shipping share", () => {
    const allocation = ledger.shipments.get(shipment.id);
    expect(allocation?.goodsEurCents).toBe(58_300); // €583.00
    expect(roundTo((allocation?.shippingShare ?? 0) * 100, 2)).toBe(14.58);
    expect(allocation?.itemCount).toBe(17);
  });

  it.each([
    ["dior", 15_945.66],
    ["nutella", 1_091.02],
    ["nike", 18_463.4],
  ])("computes the landed unit cost of %s", (id, expected) => {
    expect(taka(ledger.purchases.get(id)?.landedUnitCostBdtPoisha)).toBe(expected);
  });
});

/* ------------------------------- Example C ------------------------------- */

describe("Example C: unknown costs and rate changes", () => {
  it("leaves cost and profit unknown when no purchase has a price", () => {
    const perfume: ICostingProduct = { id: "perfume", sellPriceBdtPoisha: 500_000 };
    const unpriced: ICostingPurchase = {
      id: "purchase-perfume",
      productId: perfume.id,
      shipmentId: null,
      quantity: 2,
      unitPriceEurCents: null,
      eurToBdt: RATE,
      purchasedOn: "2026-12-01",
    };
    const sale: ICostingSale = {
      id: "sale-perfume",
      productId: perfume.id,
      quantity: 1,
      unitPriceBdtPoisha: 500_000,
      paymentStatus: "PENDING",
      deliveryStatus: "PENDING",
      soldOn: "2026-12-02",
    };
    const input: ILedgerInput = {
      products: [perfume],
      shipments: [],
      purchases: [unpriced],
      sales: [sale],
      adjustments: [],
      expenses: [],
      lowStockThreshold: 2,
    };
    const ledger = computeLedger(input);

    expect(ledger.purchases.get(unpriced.id)?.landedUnitCostBdtPoisha).toBeNull();
    expect(ledger.products.get(perfume.id)?.avgCostBdtPoisha).toBeNull();
    expect(ledger.products.get(perfume.id)?.unpricedQuantity).toBe(2);
    expect(ledger.sales.get(sale.id)?.profitBdtPoisha).toBeNull();

    const summary = summarizePeriod(input, ALL_TIME, ledger);
    expect(summary.salesMissingCost).toBe(1);
    expect(summary.revenueBdtPoisha).toBe(500_000);
    expect(summary.grossProfitBdtPoisha).toBe(0);
    expect(summary.unpaidCount).toBe(1);
    expect(summary.toDeliverCount).toBe(1);
    expect(summary.productsMissingCost).toBe(1);
  });

  it("keeps past landed costs when the business rate changes", () => {
    // After the rate goes to 150, new entries get 150. Example A's rows keep their own 142.
    const chocolate: ICostingProduct = { id: "chocolate", sellPriceBdtPoisha: null };
    const laterPurchase: ICostingPurchase = {
      id: "purchase-chocolate",
      productId: chocolate.id,
      shipmentId: null,
      quantity: 5,
      unitPriceEurCents: 300,
      eurToBdt: 150,
      purchasedOn: "2026-12-10",
    };
    const ledger = computeLedger(
      exampleA({
        products: [nutella, chocolate],
        purchases: [nutellaPurchase, laterPurchase],
      }),
    );

    expect(taka(ledger.purchases.get(nutellaPurchase.id)?.landedUnitCostBdtPoisha)).toBe(1201.33);
    expect(taka(ledger.purchases.get(laterPurchase.id)?.landedUnitCostBdtPoisha)).toBe(450);
  });
});

/* ------------------------------- other rules ------------------------------- */

describe("engine rules", () => {
  it("ignores soft-deleted records", () => {
    const deletedSale: ICostingSale = { ...nutellaSale, deletedAt: new Date() };
    const ledger = computeLedger(exampleA({ sales: [deletedSale] }));
    expect(ledger.products.get(nutella.id)?.inStock).toBe(12);
    expect(ledger.sales.has(deletedSale.id)).toBe(false);
  });

  it("does not allocate shipping when the shipment has no priced goods", () => {
    const unpriced: ICostingPurchase = { ...nutellaPurchase, unitPriceEurCents: null };
    const allocation = computeLedger(exampleA({ purchases: [unpriced] })).shipments.get("S1");
    expect(allocation?.goodsEurCents).toBe(0);
    expect(allocation?.shippingShare).toBe(0);
    expect(allocation?.customsPerEurBdt).toBe(0);
    expect(allocation?.unpricedItemCount).toBe(12);
  });

  it("uses only the purchase rate when there is no shipment", () => {
    const direct: ICostingPurchase = { ...nutellaPurchase, shipmentId: null };
    const ledger = computeLedger(exampleA({ purchases: [direct] }));
    expect(taka(ledger.purchases.get(direct.id)?.landedUnitCostBdtPoisha)).toBe(923);
  });

  it("weights the average cost by quantity", () => {
    const stats = computeProductStats(
      nutella,
      {
        purchases: [
          { ...nutellaPurchase, id: "a", quantity: 1 },
          { ...nutellaPurchase, id: "b", quantity: 3 },
        ],
        sales: [],
        adjustments: [],
      },
      new Map([
        ["a", { purchaseId: "a", landedUnitCostBdtPoisha: 100_000, landedTotalBdtPoisha: 100_000 }],
        ["b", { purchaseId: "b", landedUnitCostBdtPoisha: 200_000, landedTotalBdtPoisha: 600_000 }],
      ]),
      2,
    );
    expect(stats.avgCostBdtPoisha).toBe(175_000);
    expect(stats.marginBdtPoisha).toBe(-25_000);
  });

  it.each([
    [0, "out"],
    [-1, "out"],
    [1, "low"],
    [2, "low"],
    [3, "in_stock"],
  ] as const)("marks %i in stock as %s with a threshold of 2", (inStock, status) => {
    const adjustments: ICostingAdjustment[] = [
      { id: "adj", productId: nutella.id, delta: inStock - 12, adjustedOn: "2026-12-01" },
    ];
    const stats = computeLedger(exampleA({ sales: [], adjustments })).products.get(nutella.id);
    expect(stats?.stockStatus).toBe(status);
  });

  it("limits revenue, expenses and cash spent to the period but keeps unpaid and stock as now", () => {
    const pendingSale: ICostingSale = {
      ...nutellaSale,
      id: "pending",
      paymentStatus: "PENDING",
      soldOn: "2026-11-20",
    };
    const summary = summarizePeriod(
      exampleA({ sales: [nutellaSale, pendingSale], expenses: [eurExpense] }),
      { from: "2026-12-01", to: "2026-12-31" },
    );
    expect(summary.salesCount).toBe(1);
    expect(taka(summary.revenueBdtPoisha)).toBe(6000);
    expect(summary.unpaidCount).toBe(1);
    expect(taka(summary.unpaidBdtPoisha)).toBe(6000);
    expect(summary.itemsInStock).toBe(4);

    const november = summarizePeriod(exampleA({ expenses: [eurExpense] }), {
      from: "2026-11-01",
      to: "2026-11-30",
    });
    expect(november.cashSpent.totalBdtPoisha).toBe(0);
    expect(november.expensesBdtPoisha).toBe(0);
  });

  it("refuses a euro expense without a rate", () => {
    expect(() => expenseInBdtPoisha({ ...eurExpense, eurToBdt: null })).toThrow(/no exchange rate/);
  });
});
