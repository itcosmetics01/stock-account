import type {
  IExpenseView,
  IProductView,
  IPurchaseView,
  ISaleView,
  IShipmentView,
  IStockCountResult,
  ISummaryView,
} from "@stock-sales/shared";
import { beforeAll, describe, expect, it } from "vitest";
import { dataOf, type IApiClient, signIn } from "./helpers.js";

/** Records of business A, seen by the owner of business B. */
describe("business isolation", () => {
  let ownerA: IApiClient;
  let ownerB: IApiClient;
  const ids = { product: "", shipment: "", purchase: "", sale: "", expense: "", adjustment: "" };
  const BARCODE = "3348901250146";

  beforeAll(async () => {
    ownerA = (await signIn()).api;
    ownerB = (await signIn()).api;

    const product = dataOf<IProductView>(
      await ownerA.post("/api/products", { name: "Dior Sauvage", barcode: BARCODE }),
    );
    const shipment = dataOf<IShipmentView>(
      await ownerA.post("/api/shipments", { shippingEur: 10 }),
    );
    const purchase = dataOf<IPurchaseView>(
      await ownerA.post("/api/purchases", {
        productId: product.id,
        shipmentId: shipment.id,
        quantity: 2,
        unitPriceEur: 95,
      }),
    );
    const sale = dataOf<ISaleView>(
      await ownerA.post("/api/sales", { productId: product.id, quantity: 1, unitPriceBdt: 19_500 }),
    );
    const expense = dataOf<IExpenseView>(
      await ownerA.post("/api/expenses", { type: "PACKAGING", amount: 300 }),
    );
    const count = dataOf<IStockCountResult>(
      await ownerA.post("/api/stock/count", { productId: product.id, counted: 0 }),
    );

    Object.assign(ids, {
      product: product.id,
      shipment: shipment.id,
      purchase: purchase.id,
      sale: sale.id,
      expense: expense.id,
      adjustment: count.adjustment?.id ?? "",
    });
  });

  it.each([
    ["read a product", () => ownerB.get(`/api/products/${ids.product}`)],
    ["find a product by barcode", () => ownerB.get(`/api/products/by-barcode/${BARCODE}`)],
    ["edit a product", () => ownerB.patch(`/api/products/${ids.product}`, { name: "Mine" })],
    ["delete a product", () => ownerB.delete(`/api/products/${ids.product}`)],
    ["read a shipment", () => ownerB.get(`/api/shipments/${ids.shipment}`)],
    ["delete a shipment", () => ownerB.delete(`/api/shipments/${ids.shipment}`)],
    ["read a purchase", () => ownerB.get(`/api/purchases/${ids.purchase}`)],
    ["edit a purchase", () => ownerB.patch(`/api/purchases/${ids.purchase}`, { quantity: 9 })],
    ["read a sale", () => ownerB.get(`/api/sales/${ids.sale}`)],
    [
      "mark a sale paid",
      () => ownerB.patch(`/api/sales/${ids.sale}/status`, { paymentStatus: "PAID" }),
    ],
    ["delete a sale", () => ownerB.delete(`/api/sales/${ids.sale}`)],
    ["restore a sale", () => ownerB.post(`/api/sales/${ids.sale}/restore`)],
    ["read an expense", () => ownerB.get(`/api/expenses/${ids.expense}`)],
    ["delete an adjustment", () => ownerB.delete(`/api/stock/adjustments/${ids.adjustment}`)],
    [
      "count a product",
      () => ownerB.post("/api/stock/count", { productId: ids.product, counted: 5 }),
    ],
    ["buy a product", () => ownerB.post("/api/purchases", { productId: ids.product, quantity: 1 })],
    [
      "use a shipment",
      () =>
        ownerB.post("/api/purchases", {
          newProduct: { name: "Sneaky" },
          shipmentId: ids.shipment,
          quantity: 1,
        }),
    ],
    [
      "sell a product",
      () => ownerB.post("/api/sales", { productId: ids.product, quantity: 1, unitPriceBdt: 1 }),
    ],
  ])("returns 404 when B tries to %s of A", async (_label, attempt) => {
    expect((await attempt()).status).toBe(404);
  });

  it("lists only B's own records", async () => {
    for (const url of [
      "/api/products",
      "/api/shipments",
      "/api/purchases",
      "/api/sales",
      "/api/expenses",
    ]) {
      expect(dataOf<unknown[]>(await ownerB.get(url))).toEqual([]);
    }
    const summary = dataOf<ISummaryView>(await ownerB.get("/api/summary?preset=all_time"));
    expect(summary.itemsInStock).toBe(0);
    expect(summary.revenueBdtPoisha).toBe(0);
  });

  it("leaves A's records untouched", async () => {
    const product = dataOf<IProductView>(await ownerA.get(`/api/products/${ids.product}`));
    const sale = dataOf<ISaleView>(await ownerA.get(`/api/sales/${ids.sale}`));
    expect(product.name).toBe("Dior Sauvage");
    expect(product.stats.inStock).toBe(0);
    expect(sale.paymentStatus).toBe("PENDING");
  });
});
