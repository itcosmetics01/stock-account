import type {
  IDeletedView,
  IExpenseView,
  IProductView,
  IPurchaseView,
  ISaleView,
  IShipmentView,
  IStockCountResult,
  ISummaryView,
} from "@stock-sales/shared";
import { beforeAll, describe, expect, it } from "vitest";
import { dataOf, errorOf, type IApiClient, signIn } from "./helpers.js";

describe("undo and restore", () => {
  let owner: IApiClient;
  let productId: string;

  beforeAll(async () => {
    owner = (await signIn()).api;
    const purchase = dataOf<IPurchaseView>(
      await owner.post("/api/purchases", {
        newProduct: { name: "Nutella 750 g" },
        quantity: 10,
        unitPriceEur: 6.5,
      }),
    );
    productId = purchase.productId;
  });

  const inStock = async () =>
    dataOf<IProductView>(await owner.get(`/api/products/${productId}`)).stats.inStock;

  it("deletes a sale, hides it, then restores it", async () => {
    const before = await inStock();
    const sale = dataOf<ISaleView>(
      await owner.post("/api/sales", { productId, quantity: 2, unitPriceBdt: 1_500 }),
    );
    expect(await inStock()).toBe(before - 2);

    const deleted = await owner.delete(`/api/sales/${sale.id}`);
    expect(deleted.status).toBe(200);
    expect(dataOf<IDeletedView>(deleted).id).toBe(sale.id);
    expect((await owner.get(`/api/sales/${sale.id}`)).status).toBe(404);
    expect(dataOf<ISaleView[]>(await owner.get("/api/sales")).map((s) => s.id)).not.toContain(
      sale.id,
    );
    expect(await inStock()).toBe(before);

    const restored = await owner.post(`/api/sales/${sale.id}/restore`);
    expect(restored.status).toBe(200);
    expect(dataOf<ISaleView>(restored)).toMatchObject({ id: sale.id, quantity: 2 });
    expect(await inStock()).toBe(before - 2);

    // Restoring something that isn't deleted is harmless.
    expect((await owner.post(`/api/sales/${sale.id}/restore`)).status).toBe(200);
    expect(await inStock()).toBe(before - 2);
  });

  it("deletes and restores a purchase", async () => {
    const before = await inStock();
    const purchase = dataOf<IPurchaseView>(
      await owner.post("/api/purchases", { productId, quantity: 3, unitPriceEur: 6.5 }),
    );
    expect(await inStock()).toBe(before + 3);

    expect((await owner.delete(`/api/purchases/${purchase.id}`)).status).toBe(200);
    expect(await inStock()).toBe(before);

    expect((await owner.post(`/api/purchases/${purchase.id}/restore`)).status).toBe(200);
    expect(await inStock()).toBe(before + 3);
  });

  it("keeps a shipment while it has purchases, and restores in the right order", async () => {
    const shipment = dataOf<IShipmentView>(
      await owner.post("/api/shipments", { shippingEur: 20, customsBdt: 500 }),
    );
    const purchase = dataOf<IPurchaseView>(
      await owner.post("/api/purchases", {
        productId,
        shipmentId: shipment.id,
        quantity: 1,
        unitPriceEur: 6.5,
      }),
    );

    const refused = await owner.delete(`/api/shipments/${shipment.id}`);
    expect(refused.status).toBe(409);
    expect(errorOf(refused).message).toBe(
      "This shipment still has 1 purchase. Move or delete them first.",
    );

    expect((await owner.delete(`/api/purchases/${purchase.id}`)).status).toBe(200);
    expect((await owner.delete(`/api/shipments/${shipment.id}`)).status).toBe(200);
    expect((await owner.get(`/api/shipments/${shipment.id}`)).status).toBe(404);

    const tooEarly = await owner.post(`/api/purchases/${purchase.id}/restore`);
    expect(tooEarly.status).toBe(409);
    expect(errorOf(tooEarly).message).toBe(`Restore shipment ${shipment.code} first`);

    expect((await owner.post(`/api/shipments/${shipment.id}/restore`)).status).toBe(200);
    const restored = await owner.post(`/api/purchases/${purchase.id}/restore`);
    expect(restored.status).toBe(200);
    expect(dataOf<IPurchaseView>(restored).shipmentCode).toBe(shipment.code);
  });

  it("deletes and restores an expense", async () => {
    const expensesTotal = async () =>
      dataOf<ISummaryView>(await owner.get("/api/summary?preset=all_time")).expensesBdtPoisha;
    const before = await expensesTotal();
    const expense = dataOf<IExpenseView>(
      await owner.post("/api/expenses", { type: "LOCAL_DELIVERY", amount: 120 }),
    );
    expect(await expensesTotal()).toBe(before + 12_000);

    expect((await owner.delete(`/api/expenses/${expense.id}`)).status).toBe(200);
    expect(await expensesTotal()).toBe(before);

    expect((await owner.post(`/api/expenses/${expense.id}/restore`)).status).toBe(200);
    expect(await expensesTotal()).toBe(before + 12_000);
  });

  it("deletes and restores a stock count", async () => {
    const before = await inStock();
    const count = await owner.post("/api/stock/count", { productId, counted: before - 1 });
    expect(count.status).toBe(201);
    const { adjustment, delta } = dataOf<IStockCountResult>(count);
    expect(delta).toBe(-1);
    expect(await inStock()).toBe(before - 1);

    expect((await owner.delete(`/api/stock/adjustments/${adjustment?.id}`)).status).toBe(200);
    expect(await inStock()).toBe(before);

    expect((await owner.post(`/api/stock/adjustments/${adjustment?.id}/restore`)).status).toBe(200);
    expect(await inStock()).toBe(before - 1);
  });

  it("records nothing when the count matches the stock", async () => {
    const res = await owner.post("/api/stock/count", { productId, counted: await inStock() });
    expect(res.status).toBe(200);
    expect(dataOf<IStockCountResult>(res)).toMatchObject({ delta: 0, adjustment: null });
  });
});

describe("staff permissions", () => {
  let staff: IApiClient;
  const ids = { product: "", purchase: "", sale: "", shipment: "", expense: "", adjustment: "" };

  beforeAll(async () => {
    const owner = await signIn();
    staff = (await signIn({ role: "STAFF", businessId: owner.businessId })).api;

    // Staff record the day-to-day work themselves.
    const shipment = dataOf<IShipmentView>(await staff.post("/api/shipments", {}));
    const purchase = dataOf<IPurchaseView>(
      await staff.post("/api/purchases", {
        newProduct: { name: "Nike Air Max" },
        shipmentId: shipment.id,
        quantity: 2,
        unitPriceEur: 110,
      }),
    );
    const sale = dataOf<ISaleView>(
      await staff.post("/api/sales", {
        productId: purchase.productId,
        quantity: 1,
        unitPriceBdt: 22_000,
      }),
    );
    const expense = dataOf<IExpenseView>(
      await staff.post("/api/expenses", { type: "PACKAGING", amount: 50 }),
    );
    const count = dataOf<IStockCountResult>(
      await staff.post("/api/stock/count", { productId: purchase.productId, counted: 0 }),
    );
    Object.assign(ids, {
      product: purchase.productId,
      purchase: purchase.id,
      sale: sale.id,
      shipment: shipment.id,
      expense: expense.id,
      adjustment: count.adjustment?.id ?? "",
    });
  });

  it("lets staff edit sales and mark them paid", async () => {
    const edited = await staff.patch(`/api/sales/${ids.sale}`, { customerName: "Rahim" });
    expect(edited.status).toBe(200);
    const paid = await staff.patch(`/api/sales/${ids.sale}/status`, {
      paymentStatus: "PAID",
      paymentMethod: "BKASH",
    });
    expect(dataOf<ISaleView>(paid)).toMatchObject({
      customerName: "Rahim",
      paymentStatus: "PAID",
      paymentMethod: "BKASH",
    });
  });

  it.each([
    ["delete a sale", () => staff.delete(`/api/sales/${ids.sale}`)],
    ["restore a sale", () => staff.post(`/api/sales/${ids.sale}/restore`)],
    ["delete a purchase", () => staff.delete(`/api/purchases/${ids.purchase}`)],
    ["restore a purchase", () => staff.post(`/api/purchases/${ids.purchase}/restore`)],
    ["delete a shipment", () => staff.delete(`/api/shipments/${ids.shipment}`)],
    ["delete an expense", () => staff.delete(`/api/expenses/${ids.expense}`)],
    ["delete a stock count", () => staff.delete(`/api/stock/adjustments/${ids.adjustment}`)],
    ["delete a product", () => staff.delete(`/api/products/${ids.product}`)],
    ["read settings", () => staff.get("/api/settings")],
    ["change the exchange rate", () => staff.patch("/api/settings", { eurToBdt: 150 })],
    ["list users", () => staff.get("/api/users")],
    [
      "add a user",
      () =>
        staff.post("/api/users", {
          name: "Sneaky",
          email: "sneaky@test.example",
          password: "long-enough-password",
          role: "OWNER",
        }),
    ],
    ["export to Excel", () => staff.get("/api/export.xlsx")],
  ])("refuses staff who try to %s", async (_label, attempt) => {
    const res = await attempt();
    expect(res.status).toBe(403);
    expect(errorOf(res)).toEqual({ code: "FORBIDDEN", message: "Only the owner can do this" });
  });

  it("left everything in place", async () => {
    expect((await staff.get(`/api/sales/${ids.sale}`)).status).toBe(200);
    expect((await staff.get(`/api/purchases/${ids.purchase}`)).status).toBe(200);
    expect((await staff.get(`/api/products/${ids.product}`)).status).toBe(200);
  });
});
