import type {
  IProductDetailView,
  IProductView,
  IPurchaseView,
  IShipmentView,
} from "@stock-sales/shared";
import { beforeAll, describe, expect, it } from "vitest";
import { dataOf, errorOf, type IApiClient, signIn } from "./helpers.js";

describe("products", () => {
  let api: IApiClient;

  beforeAll(async () => {
    ({ api } = await signIn());
  });

  const listIds = async (query = "") =>
    dataOf<IProductView[]>(await api.get(`/api/products${query}`)).map((product) => product.id);

  /** Buys `quantity` of a new product and returns the product's id. */
  const stockUp = async (name: string, quantity: number) =>
    dataOf<IPurchaseView>(
      await api.post("/api/purchases", { newProduct: { name }, quantity, unitPriceEur: 1 }),
    ).productId;

  it("creates a product and finds it by barcode", async () => {
    const res = await api.post("/api/products", {
      name: "  Dior Sauvage 100 ml ",
      barcode: " 3348901250146 ",
      category: "Perfume",
      sellPriceBdt: 19_500,
    });
    expect(res.status).toBe(201);
    const product = dataOf<IProductView>(res);
    expect(product).toMatchObject({
      name: "Dior Sauvage 100 ml",
      barcode: "3348901250146",
      sellPriceBdtPoisha: 1_950_000,
      stats: { inStock: 0, avgCostBdtPoisha: null, stockStatus: "out" },
    });

    const found = await api.get("/api/products/by-barcode/3348901250146");
    expect(found.status).toBe(200);
    expect(dataOf<IProductView>(found).id).toBe(product.id);
    expect((await api.get("/api/products/by-barcode/0000000000000")).status).toBe(404);

    expect(await listIds("?q=sauvage")).toEqual([product.id]);
    expect(await listIds("?q=33489012")).toEqual([product.id]);
  });

  it("refuses duplicate names in any case, and duplicate barcodes", async () => {
    await api.post("/api/products", { name: "Nutella 750 g", barcode: "8000500310427" });

    const sameName = await api.post("/api/products", { name: "NUTELLA 750 G" });
    expect(sameName.status).toBe(409);
    expect(errorOf(sameName)).toEqual({
      code: "CONFLICT",
      message: 'You already have a product called "Nutella 750 g"',
    });

    const sameBarcode = await api.post("/api/products", {
      name: "Something else",
      barcode: "8000500310427",
    });
    expect(sameBarcode.status).toBe(409);
    expect(errorOf(sameBarcode).message).toBe('"Nutella 750 g" already has this barcode');
  });

  it("filters by stock status with the low-stock threshold", async () => {
    const low = await stockUp("Two left", 2);
    const plenty = await stockUp("Plenty", 10);
    const out = dataOf<IProductView>(await api.post("/api/products", { name: "None left" })).id;

    const lowIds = await listIds("?filter=low");
    expect(lowIds).toContain(low);
    expect(lowIds).not.toContain(plenty);
    expect(lowIds).not.toContain(out);

    const outIds = await listIds("?filter=out");
    expect(outIds).toContain(out);
    expect(outIds).not.toContain(low);

    const either = await listIds("?filter=low_or_out");
    expect(either).toEqual(expect.arrayContaining([low, out]));
    expect(either).not.toContain(plenty);
  });

  it("shows the product's history, newest first", async () => {
    const purchase = dataOf<IPurchaseView>(
      await api.post("/api/purchases", {
        newProduct: { name: "Nike Air Max" },
        quantity: 3,
        unitPriceEur: 110,
        shop: "Foot Locker",
        purchasedOn: "2026-12-01",
      }),
    );
    await api.post("/api/sales", {
      productId: purchase.productId,
      quantity: 1,
      unitPriceBdt: 22_000,
      customerName: "Karim",
      soldOn: "2026-12-03",
    });
    await api.post("/api/stock/count", {
      productId: purchase.productId,
      counted: 1,
      adjustedOn: "2026-12-04",
    });

    const detail = dataOf<IProductDetailView>(await api.get(`/api/products/${purchase.productId}`));
    expect(detail.stats.inStock).toBe(1);
    expect(
      detail.history.map(({ kind, date, stockChange, label }) => ({
        kind,
        date,
        stockChange,
        label,
      })),
    ).toEqual([
      { kind: "ADJUSTMENT", date: "2026-12-04", stockChange: -1, label: "Stock count" },
      { kind: "SALE", date: "2026-12-03", stockChange: -1, label: "Sold · Karim" },
      { kind: "PURCHASE", date: "2026-12-01", stockChange: 3, label: "Bought at Foot Locker" },
    ]);
  });

  it("archives a product that has history instead of deleting it", async () => {
    const purchase = dataOf<IPurchaseView>(
      await api.post("/api/purchases", { newProduct: { name: "Old perfume" }, quantity: 1 }),
    );
    const { productId } = purchase;

    // Even a deleted purchase counts, since it can still be restored.
    await api.delete(`/api/purchases/${purchase.id}`);
    const refused = await api.delete(`/api/products/${productId}`);
    expect(refused.status).toBe(409);
    expect(errorOf(refused).message).toMatch(/Archive it instead\.$/);

    const archived = await api.patch(`/api/products/${productId}`, { archived: true });
    expect(dataOf<IProductView>(archived).archivedAt).not.toBeNull();
    expect(await listIds()).not.toContain(productId);
    expect(await listIds("?includeArchived=true")).toContain(productId);

    const back = await api.patch(`/api/products/${productId}`, { archived: false });
    expect(dataOf<IProductView>(back).archivedAt).toBeNull();
    expect(await listIds()).toContain(productId);
  });

  it("deletes a product without history", async () => {
    const product = dataOf<IProductView>(await api.post("/api/products", { name: "Typo" }));
    expect((await api.delete(`/api/products/${product.id}`)).status).toBe(200);
    expect((await api.get(`/api/products/${product.id}`)).status).toBe(404);
  });

  it("creates the product and the purchase together, or neither", async () => {
    const before = await listIds("?includeArchived=true");
    const res = await api.post("/api/purchases", {
      newProduct: { name: "Ghost product" },
      shipmentId: "0190f3a2-0000-7000-8000-000000000000",
      quantity: 1,
    });
    expect(res.status).toBe(404);
    expect(await listIds("?includeArchived=true")).toEqual(before);
  });
});

describe("shipments", () => {
  let api: IApiClient;

  beforeAll(async () => {
    ({ api } = await signIn());
  });

  const nextCode = async () =>
    dataOf<{ code: string }>(await api.get("/api/shipments/next-code")).code;

  it("numbers shipments S1, S2… and never reuses a code", async () => {
    expect(await nextCode()).toBe("S1");
    const first = dataOf<IShipmentView>(await api.post("/api/shipments", { method: "LUGGAGE" }));
    const second = dataOf<IShipmentView>(await api.post("/api/shipments", {}));
    expect([first.code, second.code]).toEqual(["S1", "S2"]);
    expect(first).toMatchObject({ method: "LUGGAGE", status: "PREPARING", eurToBdt: 142 });

    await api.delete(`/api/shipments/${second.id}`);
    expect(await nextCode()).toBe("S3");

    const custom = dataOf<IShipmentView>(await api.post("/api/shipments", { code: "dhl-7" }));
    expect(custom.code).toBe("DHL-7");

    const clash = await api.post("/api/shipments", { code: "s1" });
    expect(clash.status).toBe(409);
    expect(errorOf(clash).message).toBe("Shipment S1 already exists");
  });

  it("splits shipping and customs by value (Example B)", async () => {
    const shipment = dataOf<IShipmentView>(
      await api.post("/api/shipments", { shippingEur: 85, customsBdt: 3_000 }),
    );
    const buy = async (name: string, quantity: number, unitPriceEur: number) =>
      dataOf<IPurchaseView>(
        await api.post("/api/purchases", {
          newProduct: { name },
          shipmentId: shipment.id,
          quantity,
          unitPriceEur,
        }),
      ).id;
    const dior = await buy("Dior", 3, 95);
    const nutella = await buy("Nutella", 12, 6.5);
    const nike = await buy("Nike", 2, 110);

    const view = dataOf<IShipmentView>(await api.get(`/api/shipments/${shipment.id}`));
    expect(view).toMatchObject({
      goodsEurCents: 58_300,
      shippingPercent: 14.58,
      customsPer100EurBdtPoisha: 51_458,
      itemCount: 17,
      unpricedItemCount: 0,
      purchaseCount: 3,
    });

    const landed = async (id: string) =>
      dataOf<IPurchaseView>(await api.get(`/api/purchases/${id}`)).landedUnitCostBdtPoisha;
    expect(await landed(dior)).toBe(1_594_566);
    expect(await landed(nutella)).toBe(109_102);
    expect(await landed(nike)).toBe(1_846_340);
  });
});
