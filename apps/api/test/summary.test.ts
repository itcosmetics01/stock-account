import {
  type ILedgerInput,
  type IPeriodQuery,
  type IExpenseView,
  type IProductView,
  type IPurchaseView,
  type ISaleView,
  type IShipmentView,
  type IStockCountResult,
  type ISummaryView,
  resolvePeriodQuery,
  summarizePeriod,
} from "@stock-sales/shared";
import { beforeAll, describe, expect, it } from "vitest";
import { toSummaryView } from "../src/modules/summary/summary.mapper.js";
import { dataOf, type IApiClient, signIn } from "./helpers.js";

/**
 * Example A of the spec, entered through the API:
 * 12 × Nutella at €6.50 in shipment S1 (shipping €20, customs ৳500), rate 142,
 * 4 sold at ৳1,500, a count of 7, and an €8 expense.
 */
describe("Example A through the API", () => {
  let api: IApiClient;
  let shipment: IShipmentView;
  let purchase: IPurchaseView;
  let sale: ISaleView;
  let count: IStockCountResult;
  let expense: IExpenseView;

  beforeAll(async () => {
    ({ api } = await signIn());

    shipment = dataOf<IShipmentView>(
      await api.post("/api/shipments", {
        sentOn: "2026-12-01",
        method: "LUGGAGE",
        status: "ARRIVED",
        shippingEur: 20,
        customsBdt: 500,
      }),
    );
    purchase = dataOf<IPurchaseView>(
      await api.post("/api/purchases", {
        newProduct: { name: "Nutella 750 g", sellPriceBdt: 1_500 },
        shipmentId: shipment.id,
        quantity: 12,
        unitPriceEur: 6.5,
        purchasedOn: "2026-12-01",
      }),
    );
    sale = dataOf<ISaleView>(
      await api.post("/api/sales", {
        productId: purchase.productId,
        quantity: 4,
        unitPriceBdt: 1_500,
        paymentStatus: "PAID",
        paymentMethod: "BKASH",
        deliveryStatus: "DELIVERED",
        soldOn: "2026-12-05",
      }),
    );
    count = dataOf<IStockCountResult>(
      await api.post("/api/stock/count", {
        productId: purchase.productId,
        counted: 7,
        adjustedOn: "2026-12-06",
      }),
    );
    expense = dataOf<IExpenseView>(
      await api.post("/api/expenses", {
        type: "FACEBOOK_ADS",
        amount: 8,
        currency: "EUR",
        spentOn: "2026-12-06",
      }),
    );
  });

  /** The same records as plain engine input, written independently of the API's mapping. */
  const engineInput = (): ILedgerInput => ({
    products: [{ id: purchase.productId, sellPriceBdtPoisha: 150_000 }],
    shipments: [
      {
        id: shipment.id,
        sentOn: "2026-12-01",
        shippingEurCents: 2_000,
        customsBdtPoisha: 50_000,
        eurToBdt: 142,
      },
    ],
    purchases: [
      {
        id: purchase.id,
        productId: purchase.productId,
        shipmentId: shipment.id,
        quantity: 12,
        unitPriceEurCents: 650,
        eurToBdt: 142,
        purchasedOn: "2026-12-01",
      },
    ],
    sales: [
      {
        id: sale.id,
        productId: purchase.productId,
        quantity: 4,
        unitPriceBdtPoisha: 150_000,
        paymentStatus: "PAID",
        deliveryStatus: "DELIVERED",
        soldOn: "2026-12-05",
      },
    ],
    adjustments: [
      {
        id: count.adjustment?.id ?? "",
        productId: purchase.productId,
        delta: -1,
        adjustedOn: "2026-12-06",
      },
    ],
    expenses: [
      { id: expense.id, amountMinor: 800, currency: "EUR", eurToBdt: 142, spentOn: "2026-12-06" },
    ],
    lowStockThreshold: 2,
  });

  it("stores the rate and computes the landed unit cost (৳1,201.33)", () => {
    expect(shipment).toMatchObject({ code: "S1", eurToBdt: 142, goodsEurCents: 0 });
    expect(purchase).toMatchObject({
      eurToBdt: 142,
      unitPriceEurCents: 650,
      totalEurCents: 7_800,
      shipmentCode: "S1",
      landedUnitCostBdtPoisha: 120_133,
    });
  });

  it("computes the sale's revenue, COGS and profit", () => {
    expect(sale).toMatchObject({
      revenueBdtPoisha: 600_000,
      cogsBdtPoisha: 480_533,
      profitBdtPoisha: 119_467,
    });
  });

  it("turns a count of 7 into a −1 adjustment", async () => {
    expect(count).toMatchObject({ counted: 7, previousInStock: 8, delta: -1 });
    expect(count.adjustment).toMatchObject({ delta: -1, reason: "Stock count" });

    const product = dataOf<IProductView>(await api.get(`/api/products/${purchase.productId}`));
    expect(product.stats).toMatchObject({
      inStock: 7,
      avgCostBdtPoisha: 120_133,
      stockValueBdtPoisha: 840_933,
      marginBdtPoisha: 29_867,
      stockStatus: "in_stock",
    });
  });

  it("converts the €8 expense at the business rate", () => {
    expect(expense).toMatchObject({ amountMinor: 800, eurToBdt: 142, amountBdtPoisha: 113_600 });
  });

  it("returns the spec's summary figures", async () => {
    const summary = dataOf<ISummaryView>(await api.get("/api/summary?preset=all_time"));
    expect(summary).toMatchObject({
      period: { preset: "all_time", from: null, to: null },
      revenueBdtPoisha: 600_000,
      cogsBdtPoisha: 480_533,
      grossProfitBdtPoisha: 119_467,
      expensesBdtPoisha: 113_600,
      netProfitBdtPoisha: 5_867,
      salesCount: 1,
      itemsSold: 4,
      salesMissingCost: 0,
      unpaidCount: 0,
      toDeliverCount: 0,
      itemsInStock: 7,
      stockValueBdtPoisha: 840_933,
      cashSpent: {
        goodsBdtPoisha: 1_107_600,
        shippingBdtPoisha: 284_000,
        customsBdtPoisha: 50_000,
        expensesBdtPoisha: 113_600,
        totalBdtPoisha: 1_555_200,
      },
    });
    expect(summary.display).toMatchObject({ revenue: "৳6,000", cashSpent: "৳15,552" });
  });

  it.each<IPeriodQuery>([
    { preset: "all_time" },
    { from: "2026-12-01", to: "2026-12-31" },
    { from: "2026-12-01", to: "2026-12-05" },
    { from: "2026-12-06" },
    { to: "2026-11-30" },
  ])("matches the engine for %o", async (query) => {
    const search = new URLSearchParams(
      Object.entries(query).filter((entry): entry is [string, string] => entry[1] !== undefined),
    );
    const res = await api.get(`/api/summary?${search.toString()}`);
    const { period, preset } = resolvePeriodQuery(query);
    expect(dataOf<ISummaryView>(res)).toEqual(
      toSummaryView(summarizePeriod(engineInput(), period), period, preset),
    );
  });

  it("only counts what happened inside the period", async () => {
    const summary = dataOf<ISummaryView>(await api.get("/api/summary?from=2026-12-06"));
    expect(summary).toMatchObject({
      revenueBdtPoisha: 0,
      salesCount: 0,
      expensesBdtPoisha: 113_600,
      netProfitBdtPoisha: -113_600,
      cashSpent: { goodsBdtPoisha: 0, shippingBdtPoisha: 0, totalBdtPoisha: 113_600 },
      // Stock is always "now".
      itemsInStock: 7,
    });
  });

  it("counts a returned sale as 0 and puts the items back", async () => {
    const returned = await api.patch(`/api/sales/${sale.id}/status`, {
      deliveryStatus: "RETURNED",
    });
    expect(dataOf<ISaleView>(returned)).toMatchObject({
      revenueBdtPoisha: 0,
      cogsBdtPoisha: 0,
      profitBdtPoisha: 0,
    });

    const product = dataOf<IProductView>(await api.get(`/api/products/${purchase.productId}`));
    expect(product.stats.inStock).toBe(11);
    const summary = dataOf<ISummaryView>(await api.get("/api/summary?preset=all_time"));
    expect(summary).toMatchObject({ revenueBdtPoisha: 0, itemsInStock: 11 });

    await api.patch(`/api/sales/${sale.id}/status`, { deliveryStatus: "DELIVERED" });
    const restored = dataOf<ISummaryView>(await api.get("/api/summary?preset=all_time"));
    expect(restored).toMatchObject({ revenueBdtPoisha: 600_000, itemsInStock: 7 });
  });

  it("keeps past costs when the business rate changes", async () => {
    const settings = await api.patch("/api/settings", { eurToBdt: 150 });
    expect(settings.status).toBe(200);

    const past = dataOf<IPurchaseView>(await api.get(`/api/purchases/${purchase.id}`));
    expect(past).toMatchObject({ eurToBdt: 142, landedUnitCostBdtPoisha: 120_133 });

    // New entries get the new rate.
    const later = dataOf<IPurchaseView>(
      await api.post("/api/purchases", {
        newProduct: { name: "Kinder Bueno" },
        quantity: 5,
        unitPriceEur: 3,
      }),
    );
    expect(later).toMatchObject({ eurToBdt: 150, landedUnitCostBdtPoisha: 45_000 });
  });
});

/** Example C: a purchase without a price. */
describe("unknown costs", () => {
  it("reports a sale missing its cost until the price is filled in", async () => {
    const { api } = await signIn();
    const purchase = dataOf<IPurchaseView>(
      await api.post("/api/purchases", {
        newProduct: { name: "Perfume", sellPriceBdt: 5_000 },
        quantity: 2,
        purchasedOn: "2026-12-01",
      }),
    );
    expect(purchase).toMatchObject({ unitPriceEurCents: null, landedUnitCostBdtPoisha: null });

    const sale = dataOf<ISaleView>(
      await api.post("/api/sales", {
        productId: purchase.productId,
        quantity: 1,
        unitPriceBdt: 5_000,
        soldOn: "2026-12-02",
      }),
    );
    expect(sale).toMatchObject({
      revenueBdtPoisha: 500_000,
      cogsBdtPoisha: null,
      profitBdtPoisha: null,
    });

    const product = dataOf<IProductView>(await api.get(`/api/products/${purchase.productId}`));
    expect(product.stats).toMatchObject({ avgCostBdtPoisha: null, unpricedQuantity: 2 });

    const summary = dataOf<ISummaryView>(await api.get("/api/summary?preset=all_time"));
    expect(summary).toMatchObject({
      revenueBdtPoisha: 500_000,
      grossProfitBdtPoisha: 0,
      salesMissingCost: 1,
      revenueMissingCostBdtPoisha: 500_000,
      unpaidBdtPoisha: 500_000,
      unpaidCount: 1,
      toDeliverCount: 1,
      productsMissingCost: 1,
    });

    // Filling in the price later fills in the cost.
    await api.patch(`/api/purchases/${purchase.id}`, { unitPriceEur: 20 });
    const priced = dataOf<ISaleView>(await api.get(`/api/sales/${sale.id}`));
    expect(priced).toMatchObject({ cogsBdtPoisha: 284_000, profitBdtPoisha: 216_000 });
    const after = dataOf<ISummaryView>(await api.get("/api/summary?preset=all_time"));
    expect(after).toMatchObject({ salesMissingCost: 0, grossProfitBdtPoisha: 216_000 });
  });
});
